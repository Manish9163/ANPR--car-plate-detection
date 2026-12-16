"""
PlateVision — OCR Engine
"""

import logging
import re
import threading
from contextlib import nullcontext
from typing import Any, Dict, List, Optional, Tuple
import cv2
import numpy as np

try:
    import torch
except ImportError:
    torch = None

from backend.app.cv.preprocessor import PipelineStage, _encode_image_base64

logger = logging.getLogger("platevision.ocr")

# Global singleton — loaded once (thread-safe)
_ocr_reader = None
_ocr_load_attempted = False
_ocr_load_lock = threading.Lock()
_ocr_infer_lock = threading.Lock()


def _load_ocr_reader():
    """Load EasyOCR reader if environment allows, preferring workspace models directory."""
    global _ocr_reader, _ocr_load_attempted
    if _ocr_load_attempted:
        return _ocr_reader

    with _ocr_load_lock:
        if _ocr_load_attempted:
            return _ocr_reader

        try:
            import os
            import easyocr
            from backend.app.core.config import BASE_DIR
            local_model_dir = str(BASE_DIR / "ml" / "models" / "easyocr")

            if os.path.exists(local_model_dir) and os.path.exists(os.path.join(local_model_dir, "craft_mlt_25k.pth")):
                logger.info(f"Initializing EasyOCR engine from workspace directory: {local_model_dir}")
                _ocr_reader = easyocr.Reader(
                    ["en"],
                    gpu=False,
                    verbose=False,
                    model_storage_directory=local_model_dir,
                    download_enabled=False,
                )
            else:
                logger.info("Initializing EasyOCR engine (en)...")
                _ocr_reader = easyocr.Reader(["en"], gpu=False, verbose=False)

            logger.info("EasyOCR engine initialized successfully.")
        except Exception as e:
            logger.warning(f"EasyOCR not available ({e}). Using Classical CV OCR engine.")
            _ocr_reader = None
        finally:
            _ocr_load_attempted = True

        return _ocr_reader


def sort_text_regions_multiline(detections: List[Any]) -> List[Any]:
    """
    Sorts OCR bounding boxes top-to-bottom, then left-to-right within each line.
    Specifically designed for Indian 2-line plates (motorcycles, commercial, square SUVs)
    where State/RTO is on top and Series/Number is on the bottom, as well as 1-line rectangular car plates.
    """
    if not detections:
        return []

    parsed = []
    for det in detections:
        bbox, text, conf = det
        xs = [pt[0] for pt in bbox]
        ys = [pt[1] for pt in bbox]
        x_min, x_max = float(min(xs)), float(max(xs))
        y_min, y_max = float(min(ys)), float(max(ys))
        y_center = (y_min + y_max) / 2.0
        h = max(1.0, y_max - y_min)
        parsed.append({
            "det": det,
            "y_center": y_center,
            "y_min": y_min,
            "y_max": y_max,
            "x_min": x_min,
            "height": h,
        })

    median_h = float(np.median([p["height"] for p in parsed]))
    line_threshold = max(12.0, median_h * 0.55)

    # Sort primarily by vertical center
    parsed.sort(key=lambda p: p["y_center"])

    # Cluster into horizontal lines based on vertical overlap
    lines: List[List[Dict[str, Any]]] = []
    for p in parsed:
        assigned = False
        for line in lines:
            line_avg_y = sum(m["y_center"] for m in line) / len(line)
            line_y_min = min(m["y_min"] for m in line)
            line_y_max = max(m["y_max"] for m in line)
            overlap = min(p["y_max"], line_y_max) - max(p["y_min"], line_y_min)
            if abs(p["y_center"] - line_avg_y) <= line_threshold or overlap > (0.35 * p["height"]):
                line.append(p)
                assigned = True
                break
        if not assigned:
            lines.append([p])

    # Sort lines top-to-bottom
    lines.sort(key=lambda line: sum(m["y_center"] for m in line) / len(line))

    # Sort items within each line left-to-right
    sorted_detections = []
    for line in lines:
        line.sort(key=lambda m: m["x_min"])
        for m in line:
            sorted_detections.append(m["det"])

    return sorted_detections


def remove_hsrp_blue_strip(crop: np.ndarray) -> np.ndarray:
    """Mask or trim the blue vertical 'IND' ribbon on the left 14% of HSRP plates."""
    h, w = crop.shape[:2]
    if w < 30 or h < 15:
        return crop
    left_w = int(w * 0.15)
    left_strip = crop[:, :left_w]
    hsv = cv2.cvtColor(left_strip, cv2.COLOR_BGR2HSV)
    blue_mask = cv2.inRange(hsv, np.array([90, 50, 40]), np.array([135, 255, 255]))
    blue_ratio = np.count_nonzero(blue_mask) / float(max(1, left_strip.shape[0] * left_strip.shape[1]))
    if blue_ratio > 0.15:
        trimmed = crop.copy()
        trimmed[:, :int(w * 0.12)] = 255
        return trimmed
    return crop


class OCREngine:
    """
    Multi-strategy OCR engine for vehicle license plates.
    """

    def read_plate(
        self,
        plate_image: np.ndarray,
        stage_offset: int = 0,
    ) -> Tuple[str, float, Optional[PipelineStage]]:
        """
        Run OCR on a plate crop.
        Returns: (raw_text, confidence, pipeline_stage)
        """
        reader = _load_ocr_reader()

        if reader is not None:
            try:
                return self._read_easyocr(plate_image, reader, stage_offset)
            except Exception as e:
                logger.warning(f"EasyOCR inference error: {e}. Falling back to Classical CV OCR.")

        return self._read_classical_cv(plate_image, stage_offset)

    def _read_easyocr(
        self,
        plate_image: np.ndarray,
        reader: Any,
        stage_offset: int,
    ) -> Tuple[str, float, Optional[PipelineStage]]:
        """Deep learning EasyOCR text extraction with multi-scale resolution adaptation and HSRP / 2-line handling."""
        h, w = plate_image.shape[:2]

        # Step 1: Pre-clean HSRP blue strip to prevent 'IND' ribbon from polluting character extraction
        clean_input = remove_hsrp_blue_strip(plate_image)

        # Step 2: Multi-scale resolution adaptation:
        # CRAFT text detector requires at least 70-80px character height to reliably detect edge characters
        scale = max(1.0, 75.0 / max(h, 1))
        if scale > 1.0 or w < 220:
            target_scale = max(scale, 220.0 / max(w, 1))
            target_w = int(w * target_scale)
            target_h = int(h * target_scale)
            scaled_crop = cv2.resize(clean_input, (target_w, target_h), interpolation=cv2.INTER_CUBIC)
        else:
            scaled_crop = clean_input

        rgb = cv2.cvtColor(scaled_crop, cv2.COLOR_BGR2RGB)

        # Step 3: Check if this is a 2-line plate (aspect ratio < 2.5:1)
        aspect_ratio = w / float(max(h, 1))
        results = []

        ctx = torch.inference_mode() if torch is not None else nullcontext()
        with _ocr_infer_lock, ctx:
            if aspect_ratio < 2.5:
                # 2-line plate: Run dual-pass horizontally on top & bottom halves to preserve line hierarchy
                h_sc, w_sc = scaled_crop.shape[:2]
                top_half = rgb[:int(h_sc * 0.55), :]
                bot_half = rgb[int(h_sc * 0.42):, :]

                res_top = reader.readtext(
                    top_half,
                    allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
                    paragraph=False,
                    mag_ratio=1.8,
                    detail=1,
                )
                res_bot = reader.readtext(
                    bot_half,
                    allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
                    paragraph=False,
                    mag_ratio=1.8,
                    detail=1,
                )

                # Shift bot_half y-coordinates back
                bot_offset_y = int(h_sc * 0.42)
                adjusted_bot = []
                for r in res_bot:
                    bbox_adj = [[pt[0], pt[1] + bot_offset_y] for pt in r[0]]
                    adjusted_bot.append((bbox_adj, r[1], r[2]))

                results = res_top + adjusted_bot

            # Pass 1 fallback or standard rectangular single-line plate pass
            if not results:
                results = reader.readtext(
                    rgb,
                    allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
                    paragraph=False,
                    mag_ratio=1.8,
                    detail=1,
                )

            # Pass 2: If results are empty or low confidence (< 0.45), apply CLAHE contrast enhancement
            total_chars = len("".join([r[1] for r in results])) if results else 0
            avg_conf = (sum(r[2] for r in results) / len(results)) if results else 0.0

            if not results or total_chars < 4 or avg_conf < 0.45:
                gray = cv2.cvtColor(scaled_crop, cv2.COLOR_BGR2GRAY)
                clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(6, 6))
                c_gray = clahe.apply(gray)
                c_rgb = cv2.cvtColor(c_gray, cv2.COLOR_GRAY2RGB)
                res_pass2 = reader.readtext(
                    c_rgb,
                    allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
                    paragraph=False,
                    mag_ratio=2.0,
                    detail=1,
                )
                pass2_chars = len("".join([r[1] for r in res_pass2])) if res_pass2 else 0
                if res_pass2 and (not results or pass2_chars > total_chars or (sum(r[2] for r in res_pass2)/len(res_pass2)) > avg_conf):
                    results = res_pass2

        # Step 4: Scale bounding box coordinates back to original crop coordinate system if scaled
        if results and (scaled_crop.shape[:2] != plate_image.shape[:2]):
            sx = plate_image.shape[1] / float(scaled_crop.shape[1])
            sy = plate_image.shape[0] / float(scaled_crop.shape[0])
            res_rescaled = []
            for r in results:
                bbox_orig = [[pt[0] * sx, pt[1] * sy] for pt in r[0]]
                res_rescaled.append((bbox_orig, r[1], r[2]))
            results = res_rescaled

        if not results:
            return self._read_classical_cv(plate_image, stage_offset)

        # Step 5: Filter small subtext boxes (height < 38% median height) like bottom laser barcodes
        if len(results) >= 2:
            box_heights = [abs(r[0][2][1] - r[0][0][1]) for r in results]
            med_h = float(np.median(box_heights))
            results = [r for r, bh in zip(results, box_heights) if bh >= 0.38 * med_h]

        # Robust multi-line text sorting (top-to-bottom lines, left-to-right within line)
        results = sort_text_regions_multiline(results)

        texts = []
        confidences = []
        vis = plate_image.copy()

        for (bbox, text, conf) in results:
            clean_t = re.sub(r"[^A-Z0-9]", "", text.upper())
            if clean_t:
                texts.append(clean_t)
                confidences.append(float(conf))

                pts = np.array(bbox, dtype=np.int32)
                cv2.polylines(vis, [pts], True, (0, 255, 0), 2)
                cv2.putText(
                    vis, f"{clean_t} ({conf:.0%})",
                    (int(bbox[0][0]), max(15, int(bbox[0][1]) - 5)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 0), 1,
                )

        combined_text = " ".join(texts)
        avg_confidence = float(sum(confidences) / len(confidences)) if confidences else 0.0

        stage = PipelineStage(
            id="ocr",
            title="OCR — Text Recognition (Deep Learning)",
            stage_number=stage_offset + 1,
            description=f'Recognized text: "{combined_text}" across {len(results)} detected character region(s). Average confidence: {avg_confidence:.1%}.',
            algorithm="EasyOCR (CRAFT text detection + ResNet-VGG feature extractor + BiLSTM-CTC decoder)",
            image=vis.copy(),
            base64_preview=_encode_image_base64(vis),
            parameters={"engine": "EasyOCR", "allowlist": "A-Z 0-9"},
            metrics={
                "raw_text": combined_text,
                "num_regions": len(results),
                "avg_confidence": round(avg_confidence, 4),
            },
        )
        return combined_text, avg_confidence, stage

    def _read_classical_cv(
        self,
        plate_image: np.ndarray,
        stage_offset: int,
    ) -> Tuple[str, float, Optional[PipelineStage]]:
        """
        Classical Computer Vision character segmentation and recognition.
        Uses Otsu thresholding, connected component analysis, morphological filtering.
        """
        h_crop, w_crop = plate_image.shape[:2]
        gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY) if len(plate_image.shape) == 3 else plate_image.copy()

        # CLAHE for strong local contrast
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        contrast_boost = clahe.apply(gray)

        # Otsu thresholding + Adaptive thresholding
        _, thresh_otsu = cv2.threshold(contrast_boost, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        thresh_adapt = cv2.adaptiveThreshold(
            contrast_boost, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 15, 4
        )
        combined_bin = cv2.bitwise_or(thresh_otsu, thresh_adapt)

        # Morphological opening to detach touching borders
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
        opened = cv2.morphologyEx(combined_bin, cv2.MORPH_OPEN, kernel)

        # Find character contours
        contours, _ = cv2.findContours(opened, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        char_candidates = []
        min_char_h = int(h_crop * 0.30)
        max_char_h = int(h_crop * 0.95)
        min_char_w = int(w_crop * 0.02)
        max_char_w = int(w_crop * 0.35)

        for cnt in contours:
            x, y, w, h = cv2.boundingRect(cnt)
            aspect_ratio = w / float(h)
            area = cv2.contourArea(cnt)
            fill_ratio = area / float(w * h) if (w * h) > 0 else 0

            # Filter out non-character contours by geometry
            if min_char_h <= h <= max_char_h and min_char_w <= w <= max_char_w:
                if 0.15 <= aspect_ratio <= 1.2 and fill_ratio > 0.15:
                    char_candidates.append((x, y, w, h, cnt))

        # Sort characters multi-line: top-to-bottom lines, then left-to-right within line
        if char_candidates:
            char_candidates = sorted(char_candidates, key=lambda c: c[1] + c[3] / 2.0)
            med_ch_h = float(np.median([c[3] for c in char_candidates]))
            lines_cv: List[List[Any]] = []
            for c in char_candidates:
                cy = c[1] + c[3] / 2.0
                assigned = False
                for line in lines_cv:
                    line_avg_cy = sum(m[1] + m[3] / 2.0 for m in line) / len(line)
                    if abs(cy - line_avg_cy) < max(10.0, med_ch_h * 0.5):
                        line.append(c)
                        assigned = True
                        break
                if not assigned:
                    lines_cv.append([c])
            lines_cv.sort(key=lambda l: sum(m[1] + m[3] / 2.0 for m in l) / len(l))
            sorted_candidates = []
            for line in lines_cv:
                line.sort(key=lambda m: m[0])
                sorted_candidates.extend(line)
            char_candidates = sorted_candidates

        vis = plate_image.copy()
        segmented_count = len(char_candidates)

        recognized_chars = []
        confidences = []

        for idx, (x, y, w, h, cnt) in enumerate(char_candidates):
            roi = opened[y:y+h, x:x+w]
            ar = w / float(h)
            density = cv2.countNonZero(roi) / float(w * h) if (w * h) > 0 else 0

            is_state_pos = (idx in (0, 1))

            char_guess = ""
            conf = 0.50

            if ar < 0.32:
                char_guess = "I" if is_state_pos else "1"
                conf = 0.75
            elif density > 0.72:
                char_guess = "B" if is_state_pos else "8"
                conf = 0.65
            elif ar > 0.75:
                char_guess = "M" if is_state_pos else "0"
                conf = 0.60

            if char_guess:
                recognized_chars.append(char_guess)
                confidences.append(conf)

            # Annotate visualization
            cv2.rectangle(vis, (x, y), (x + w, y + h), (0, 255, 0), 2)
            if char_guess:
                cv2.putText(
                    vis, char_guess,
                    (x + 2, max(12, y - 4)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1,
                )

        extracted_text = "".join(recognized_chars)
        avg_conf = sum(confidences) / len(confidences) if confidences else 0.0

        stage = PipelineStage(
            id="ocr",
            title="OCR — Character Segmentation (Classical CV)",
            stage_number=stage_offset + 1,
            description=(
                f"Classical Computer Vision character segmentation extracted {segmented_count} "
                f"character candidate glyphs."
            ),
            algorithm="Otsu Binarization + Morphological Opening + Connected Components",
            image=vis.copy(),
            base64_preview=_encode_image_base64(vis),
            parameters={
                "engine": "Classical CV Segmenter",
                "filter": "Aspect Ratio [0.15, 1.2]",
                "min_height_ratio": 0.30,
            },
            metrics={
                "segmented_characters": segmented_count,
                "raw_text": extracted_text,
                "avg_confidence": round(avg_conf, 4),
            },
        )

        return extracted_text, avg_conf, stage
