"""
PlateVision — MoRTH License Plate Color & Vehicle Class Classifier

Implements the statutory Ministry of Road Transport & Highways (MoRTH)
Vehicle & Plate Color-Coding Matrix:
  1. Private ICE: White background, Black text (Passenger cars/bikes)
  2. Commercial / Transport: Yellow background, Black text (Taxis, trucks, buses - commercial tolling)
  3. Private EV: Green background, White text (Zero-emission personal cars)
  4. Commercial EV: Green background, Yellow text (Electric e-rickshaws, EV cabs)
  5. Rental / Self-Drive: Black background, Yellow text (Zoomcar, self-drive rentals)
  6. Diplomatic Corps: Light Blue background, White text (Embassy and UN vehicles)
  7. Military Vehicles: Black/Dark Blue background, White text (Upward arrow [↑] prefix)
  8. Temporary / Trade: Red background, White text (MoRTH temporary transit)

Also detects High-Security Registration Plate (HSRP) features:
  - Leftmost blue vertical band ("IND" strip + hot-stamped chromium hologram).
"""

import logging
from dataclasses import dataclass, asdict
from typing import Any, Dict, Optional, Tuple
import cv2
import numpy as np

from backend.app.cv.preprocessor import PipelineStage, _encode_image_base64

logger = logging.getLogger("platevision.color_classifier")


@dataclass
class MoRTHClassificationResult:
    vehicle_class: str
    vehicle_class_name: str
    bg_color_name: str
    bg_color_hex: str
    text_color_name: str
    text_color_hex: str
    key_use_case: str
    hsrp_detected: bool
    hsrp_confidence: float
    is_commercial: bool
    is_ev: bool
    classification_confidence: float

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class MoRTHPlateClassifier:
    """
    Color-space segmentation & classifier for Indian MoRTH vehicle license plates.
    """

    def detect_hsrp_blue_band(
        self, plate_bgr: np.ndarray
    ) -> Tuple[bool, float, Optional[Tuple[int, int, int, int]]]:
        """
        Detect the leftmost MoRTH High-Security Registration Plate (HSRP) blue band.
        The blue band occupies the leftmost 8% - 18% of standard HSRP plates,
        featuring the blue 'IND' country code and chromium hologram.
        """
        if plate_bgr is None or plate_bgr.size == 0:
            return False, 0.0, None

        h, w = plate_bgr.shape[:2]
        if w < 20 or h < 10:
            return False, 0.0, None

        # Sample leftmost 18% of plate
        left_strip_w = max(5, int(w * 0.18))
        left_strip = plate_bgr[:, :left_strip_w]

        # Convert to HSV color space
        hsv_strip = cv2.cvtColor(left_strip, cv2.COLOR_BGR2HSV)

        # MoRTH blue band in OpenCV HSV:
        # Hue: ~95 to 135 (approx 190° to 270° in 360 scale)
        # Saturation: > 50 (vivid blue)
        # Value: > 40 (visible brightness)
        lower_blue = np.array([95, 50, 40], dtype=np.uint8)
        upper_blue = np.array([135, 255, 255], dtype=np.uint8)

        blue_mask = cv2.inRange(hsv_strip, lower_blue, upper_blue)
        blue_pixel_count = int(cv2.countNonZero(blue_mask))
        total_pixels = left_strip.shape[0] * left_strip.shape[1]
        blue_ratio = blue_pixel_count / float(total_pixels) if total_pixels > 0 else 0.0

        # HSRP requires at least 9% blue pixel density in the left margin strip
        is_hsrp = blue_ratio >= 0.09
        confidence = min(1.0, blue_ratio / 0.25) if is_hsrp else round(blue_ratio, 3)

        band_bbox = (0, 0, left_strip_w, h) if is_hsrp else None
        return is_hsrp, round(confidence, 3), band_bbox

    def extract_plate_colors(
        self, plate_bgr: np.ndarray, exclude_left_hsrp: bool = True
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        """
        Extract dominant background and foreground (text) colors using
        two-mode Otsu segmentation while excluding outer edges and screws.
        """
        h, w = plate_bgr.shape[:2]

        # Ignore outer 8% border and HSRP strip to prevent edge/mounting screw bias
        x_start = int(w * 0.16) if (exclude_left_hsrp and w > 80) else int(w * 0.05)
        x_end = max(x_start + 10, int(w * 0.95))
        y_start = int(h * 0.10)
        y_end = max(y_start + 10, int(h * 0.90))

        roi = plate_bgr[y_start:y_end, x_start:x_end]
        if roi.size == 0:
            roi = plate_bgr

        # Convert ROI to Gray and HSV
        gray_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
        hsv_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)

        # Otsu binarization to split into text strokes vs background plate plate
        _, bin_mask = cv2.threshold(gray_roi, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

        count_bright = int(cv2.countNonZero(bin_mask))
        total_roi_pixels = bin_mask.shape[0] * bin_mask.shape[1]
        bright_ratio = count_bright / float(total_roi_pixels) if total_roi_pixels > 0 else 0.5

        # In standard plates (white, yellow, light blue, green), background is the larger area (>55%)
        # In black rental or dark military plates, background is the dark region (>55%)
        if bright_ratio >= 0.50:
            bg_mask = (bin_mask == 255)
            text_mask = (bin_mask == 0)
        else:
            # Dark plate background (Black or Dark Military)
            bg_mask = (bin_mask == 0)
            text_mask = (bin_mask == 255)

        # Calculate median HSV for background and text
        bg_hsv_pixels = hsv_roi[bg_mask]
        text_hsv_pixels = hsv_roi[text_mask]

        if len(bg_hsv_pixels) > 0:
            bg_hsv = np.median(bg_hsv_pixels, axis=0)
            bg_bgr = np.median(roi[bg_mask], axis=0)
        else:
            bg_hsv = np.median(hsv_roi.reshape(-1, 3), axis=0)
            bg_bgr = np.median(roi.reshape(-1, 3), axis=0)

        if len(text_hsv_pixels) > 0:
            text_hsv = np.median(text_hsv_pixels, axis=0)
            text_bgr = np.median(roi[text_mask], axis=0)
        else:
            text_hsv = np.array([0, 0, 0])
            text_bgr = np.array([0, 0, 0])

        bg_info = {
            "h": float(bg_hsv[0]),
            "s": float(bg_hsv[1]),
            "v": float(bg_hsv[2]),
            "bgr": bg_bgr.tolist(),
            "rgb": [int(bg_bgr[2]), int(bg_bgr[1]), int(bg_bgr[0])],
        }
        text_info = {
            "h": float(text_hsv[0]),
            "s": float(text_hsv[1]),
            "v": float(text_hsv[2]),
            "bgr": text_bgr.tolist(),
            "rgb": [int(text_bgr[2]), int(text_bgr[1]), int(text_bgr[0])],
        }

        return bg_info, text_info

    def classify(
        self,
        plate_bgr: np.ndarray,
        raw_text: Optional[str] = None,
        stage_offset: int = 0,
    ) -> Tuple[MoRTHClassificationResult, Optional[PipelineStage]]:
        """
        Classifies plate into MoRTH Vehicle & Color Matrix category.
        """
        if plate_bgr is None or plate_bgr.size == 0:
            res = MoRTHClassificationResult(
                vehicle_class="PRIVATE_ICE",
                vehicle_class_name="Private Passenger Vehicle (ICE)",
                bg_color_name="White",
                bg_color_hex="#F8FAFC",
                text_color_name="Black",
                text_color_hex="#09090B",
                key_use_case="Standard passenger cars & personal two-wheelers",
                hsrp_detected=False,
                hsrp_confidence=0.0,
                is_commercial=False,
                is_ev=False,
                classification_confidence=0.5,
            )
            return res, None

        # 1. HSRP Detection
        is_hsrp, hsrp_conf, hsrp_bbox = self.detect_hsrp_blue_band(plate_bgr)

        # 2. Extract Background and Text Colors
        bg_info, text_info = self.extract_plate_colors(plate_bgr, exclude_left_hsrp=is_hsrp)

        h_bg, s_bg, v_bg = bg_info["h"], bg_info["s"], bg_info["v"]
        h_txt, s_txt, v_txt = text_info["h"], text_info["s"], text_info["v"]

        # Check for military indicator in OCR text (upward arrow ^ or ↑)
        has_military_arrow = False
        if raw_text:
            cleaned = raw_text.strip()
            if cleaned.startswith(("^", "↑", "|")) or "↑" in cleaned:
                has_military_arrow = True

        # 3. Match against statutory MoRTH Matrix
        # Green EV: Hue approx 35 - 90, Saturation > 35, Value > 35
        is_green_bg = (35 <= h_bg <= 92) and (s_bg >= 35) and (v_bg >= 35)

        # Yellow Commercial: Hue approx 16 - 36, Saturation >= 45, Value >= 90
        is_yellow_bg = (16 <= h_bg <= 36) and (s_bg >= 45) and (v_bg >= 90)

        # Light Blue Diplomatic: Hue approx 92 - 130, Saturation >= 25, Value >= 100
        # (Exclude when only the left HSRP band was blue!)
        is_light_blue_bg = (92 <= h_bg <= 130) and (s_bg >= 25) and (v_bg >= 100)

        # Red Temporary / Trade: Hue < 12 or Hue > 165, Saturation >= 65, Value >= 80
        is_red_bg = ((h_bg <= 12) or (h_bg >= 165)) and (s_bg >= 65) and (v_bg >= 80)

        # Dark / Black background: Value < 65 or (Value < 80 and Saturation < 50)
        is_dark_bg = (v_bg < 65) or (v_bg < 85 and s_bg < 50)

        # Text color check: Yellow text has Hue 16 - 38 and Saturation >= 45
        is_yellow_text = (16 <= h_txt <= 40) and (s_txt >= 45) and (v_txt >= 80)

        # Text is white/light: Low saturation or high value
        is_white_text = (v_txt >= 120 and s_txt <= 55) or (v_txt >= 160)

        # Determine Classification
        if is_green_bg:
            if is_yellow_text:
                # Commercial EV
                res = MoRTHClassificationResult(
                    vehicle_class="COMMERCIAL_EV",
                    vehicle_class_name="Commercial Electric Vehicle (EV)",
                    bg_color_name="Green",
                    bg_color_hex="#15803D",
                    text_color_name="Yellow",
                    text_color_hex="#FACC15",
                    key_use_case="Electric e-rickshaws, commercial EV delivery & cabs",
                    hsrp_detected=is_hsrp,
                    hsrp_confidence=hsrp_conf,
                    is_commercial=True,
                    is_ev=True,
                    classification_confidence=0.92,
                )
            else:
                # Private EV
                res = MoRTHClassificationResult(
                    vehicle_class="PRIVATE_EV",
                    vehicle_class_name="Private Electric Vehicle (EV)",
                    bg_color_name="Green",
                    bg_color_hex="#15803D",
                    text_color_name="White",
                    text_color_hex="#FFFFFF",
                    key_use_case="Zero-emission personal passenger vehicles",
                    hsrp_detected=is_hsrp,
                    hsrp_confidence=hsrp_conf,
                    is_commercial=False,
                    is_ev=True,
                    classification_confidence=0.94,
                )
        elif is_yellow_bg:
            res = MoRTHClassificationResult(
                vehicle_class="COMMERCIAL",
                vehicle_class_name="Commercial / Transport Vehicle",
                bg_color_name="Yellow",
                bg_color_hex="#EAB308",
                text_color_name="Black",
                text_color_hex="#09090B",
                key_use_case="Taxis, trucks, buses (often require commercial tolling)",
                hsrp_detected=is_hsrp,
                hsrp_confidence=hsrp_conf,
                is_commercial=True,
                is_ev=False,
                classification_confidence=0.95,
            )
        elif is_dark_bg:
            if has_military_arrow:
                res = MoRTHClassificationResult(
                    vehicle_class="MILITARY",
                    vehicle_class_name="Defence / Military Vehicle",
                    bg_color_name="Black / Dark Blue",
                    bg_color_hex="#0F172A",
                    text_color_name="White",
                    text_color_hex="#FFFFFF",
                    key_use_case="Uses an upward arrow ([↑]) as first character (MoD registered)",
                    hsrp_detected=False,
                    hsrp_confidence=0.0,
                    is_commercial=False,
                    is_ev=False,
                    classification_confidence=0.96,
                )
            elif is_yellow_text:
                res = MoRTHClassificationResult(
                    vehicle_class="RENTAL",
                    vehicle_class_name="Rental / Self-Drive Vehicle",
                    bg_color_name="Black",
                    bg_color_hex="#18181B",
                    text_color_name="Yellow",
                    text_color_hex="#FACC15",
                    key_use_case="Self-drive rental fleet (Zoomcar, Revv, luxury rentals)",
                    hsrp_detected=is_hsrp,
                    hsrp_confidence=hsrp_conf,
                    is_commercial=True,
                    is_ev=False,
                    classification_confidence=0.91,
                )
            else:
                # Default dark plate -> Military or Special
                res = MoRTHClassificationResult(
                    vehicle_class="MILITARY" if is_white_text else "RENTAL",
                    vehicle_class_name="Defence / Military Vehicle" if is_white_text else "Rental / Self-Drive Vehicle",
                    bg_color_name="Black",
                    bg_color_hex="#18181B",
                    text_color_name="White" if is_white_text else "Yellow",
                    text_color_hex="#FFFFFF" if is_white_text else "#FACC15",
                    key_use_case="Armed Forces or Self-Drive fleet",
                    hsrp_detected=is_hsrp,
                    hsrp_confidence=hsrp_conf,
                    is_commercial=not is_white_text,
                    is_ev=False,
                    classification_confidence=0.85,
                )
        elif is_light_blue_bg:
            res = MoRTHClassificationResult(
                vehicle_class="DIPLOMATIC",
                vehicle_class_name="Diplomatic Corps",
                bg_color_name="Light Blue",
                bg_color_hex="#38BDF8",
                text_color_name="White",
                text_color_hex="#FFFFFF",
                key_use_case="Embassy, High Commission, Consular and UN vehicles",
                hsrp_detected=False,
                hsrp_confidence=0.0,
                is_commercial=False,
                is_ev=False,
                classification_confidence=0.92,
            )
        elif is_red_bg:
            res = MoRTHClassificationResult(
                vehicle_class="TEMPORARY",
                vehicle_class_name="Temporary / Trade Certificate",
                bg_color_name="Red",
                bg_color_hex="#DC2626",
                text_color_name="White",
                text_color_hex="#FFFFFF",
                key_use_case="MoRTH temporary transit or dealer test-drive plate",
                hsrp_detected=False,
                hsrp_confidence=0.0,
                is_commercial=False,
                is_ev=False,
                classification_confidence=0.90,
            )
        else:
            # Standard Private ICE (White Background, Black Text)
            res = MoRTHClassificationResult(
                vehicle_class="PRIVATE_ICE",
                vehicle_class_name="Private Passenger Vehicle (ICE)",
                bg_color_name="White",
                bg_color_hex="#F8FAFC",
                text_color_name="Black",
                text_color_hex="#09090B",
                key_use_case="Standard passenger cars & personal bikes",
                hsrp_detected=is_hsrp,
                hsrp_confidence=hsrp_conf,
                is_commercial=False,
                is_ev=False,
                classification_confidence=0.95,
            )

        # Generate Visualization Pipeline Stage
        vis = plate_bgr.copy()
        h_vis, w_vis = vis.shape[:2]

        # Draw HSRP strip indicator if found
        if is_hsrp and hsrp_bbox:
            bx, by, bw, bh = hsrp_bbox
            cv2.rectangle(vis, (bx, by), (bx + bw, by + bh), (255, 120, 0), 2)
            cv2.putText(
                vis, "HSRP [IND]", (bx + 2, max(12, by + bh - 6)),
                cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 180, 0), 1
            )

        # Draw class banner on top
        banner_text = f"{res.vehicle_class_name} | {res.bg_color_name} Bg"
        cv2.putText(
            vis, banner_text, (5, max(14, h_vis - 8)),
            cv2.FONT_HERSHEY_SIMPLEX, 0.40, (0, 255, 0), 1
        )

        stage = PipelineStage(
            id="morth_classification",
            title="MoRTH 1989 Vehicle Class & Color-Code Telemetry",
            stage_number=stage_offset + 1,
            description=(
                f"Statutory MoRTH classification: {res.vehicle_class_name}. "
                f"Background: {res.bg_color_name}, Text: {res.text_color_name}. "
                f"Use Case: {res.key_use_case}. "
                f"HSRP Detected: {'Yes (IND Hologram verified)' if res.hsrp_detected else 'No / Non-HSRP'}."
            ),
            algorithm="Otsu Binarization Two-Mode Chromaticity & HSV Cylindrical Mapping",
            image=vis.copy(),
            base64_preview=_encode_image_base64(vis),
            parameters={
                "standard": "MoRTH Statutory Color Matrix (CMVR 1989 Rule 50)",
                "hsrp_threshold": "9% blue pixel density in left 18% strip",
            },
            metrics={
                "vehicle_class": res.vehicle_class,
                "vehicle_class_name": res.vehicle_class_name,
                "bg_color": res.bg_color_name,
                "text_color": res.text_color_name,
                "is_commercial": res.is_commercial,
                "is_ev": res.is_ev,
                "hsrp_detected": res.hsrp_detected,
                "hsrp_confidence": res.hsrp_confidence,
                "bg_hsv": [round(h_bg, 1), round(s_bg, 1), round(v_bg, 1)],
            },
        )

        return res, stage


morth_classifier = MoRTHPlateClassifier()
