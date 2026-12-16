"""
PlateVision — Plate Detector

YOLOv8 license plate detection with automatic model management
and contour-based fallback.
"""

import logging
import os
import threading
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np
try:
    import torch
except ImportError:
    torch = None

from backend.app.cv.preprocessor import PipelineStage, _encode_image_base64

logger = logging.getLogger("platevision.detector")

# Global singleton for the YOLO model — loaded once (thread-safe)
_yolo_model = None
_yolo_load_attempted = False
_yolo_load_lock = threading.Lock()
_yolo_infer_lock = threading.Lock()


def _load_yolo_model(model_path: str = None) -> Optional[Any]:
    """Load YOLOv8 model for license plate detection."""
    global _yolo_model, _yolo_load_attempted
    if _yolo_load_attempted:
        return _yolo_model

    with _yolo_load_lock:
        if _yolo_load_attempted:
            return _yolo_model

        try:
            from ultralytics import YOLO

            candidates = []
            if model_path:
                candidates.append(model_path)
            # Check standard locations
            from backend.app.core.config import BASE_DIR
            candidates.append(str(BASE_DIR / "ml" / "models" / "plate_detector.pt"))
            candidates.append(str(BASE_DIR / "ml" / "models" / "license_plate_yolov8n.pt"))
            candidates.append("ml/models/plate_detector.pt")
            candidates.append("ml/models/license_plate_yolov8n.pt")

            chosen_path = None
            for p in candidates:
                if p and os.path.exists(p):
                    chosen_path = p
                    break

            if chosen_path:
                logger.info(f"Loading custom license plate detector from {chosen_path}")
                _yolo_model = YOLO(chosen_path)
            else:
                logger.warning("Custom plate model not found. Attempting YOLOv8n general detector...")
                _yolo_model = YOLO("yolov8n.pt")

            logger.info("YOLO model loaded successfully.")
        except Exception as e:
            logger.warning(f"Failed to load YOLO model: {e}. Falling back to contour-based detection.")
            _yolo_model = None
        finally:
            _yolo_load_attempted = True

        return _yolo_model


class PlateDetector:
    """
    License plate detector with two strategies:
    1. YOLOv8 deep learning detection (primary)
    2. Contour-based classical detection (fallback)
    """

    def __init__(self, confidence_threshold: float = 0.20, iou_threshold: float = 0.45):
        self.confidence_threshold = confidence_threshold
        self.iou_threshold = iou_threshold

    def detect(
        self,
        img: np.ndarray,
        model_path: str = None,
        stage_offset: int = 0,
    ) -> Tuple[Optional[np.ndarray], Optional[Dict[str, Any]], Optional[PipelineStage]]:
        """
        Detect license plate in image.
        Returns: (plate_crop, detection_info, pipeline_stage)
        detection_info: {"bbox": [x1,y1,x2,y2], "confidence": float, "method": str}
        """
        model = _load_yolo_model(model_path)

        if model is not None:
            return self._detect_yolo(img, model, stage_offset)
        else:
            return self._detect_contour(img, stage_offset)

    def _detect_yolo(
        self,
        img: np.ndarray,
        model: Any,
        stage_offset: int,
    ) -> Tuple[Optional[np.ndarray], Optional[Dict[str, Any]], Optional[PipelineStage]]:
        """YOLOv8-based detection."""
        with _yolo_infer_lock:
            if torch is not None:
                with torch.inference_mode():
                    results = model(img, conf=self.confidence_threshold, iou=self.iou_threshold, verbose=False)
            else:
                results = model(img, conf=self.confidence_threshold, iou=self.iou_threshold, verbose=False)

        best_box = None
        best_conf = 0.0
        method = "yolov8"

        for result in results:
            boxes = result.boxes
            if boxes is None or len(boxes) == 0:
                continue
            for box in boxes:
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                if conf > best_conf:
                    best_conf = conf
                    best_box = box.xyxy[0].cpu().numpy().astype(int)

        if best_box is None:
            # Fallback to contour if YOLO finds nothing
            logger.info("YOLO found no detections. Falling back to contour-based detection.")
            return self._detect_contour(img, stage_offset)

        x1, y1, x2, y2 = best_box
        h, w = img.shape[:2]

        # Add 12% horizontal padding and 10% vertical padding to capture edge characters
        pad_x = int((x2 - x1) * 0.12)
        pad_y = int((y2 - y1) * 0.10)
        x1 = max(0, x1 - pad_x)
        y1 = max(0, y1 - pad_y)
        x2 = min(w, x2 + pad_x)
        y2 = min(h, y2 + pad_y)

        plate_crop = img[y1:y2, x1:x2]
        if plate_crop.size == 0:
            return self._detect_contour(img, stage_offset)

        detection_info = {
            "bbox": [int(x1), int(y1), int(x2), int(y2)],
            "confidence": round(best_conf, 4),
            "method": method,
        }

        # Create annotated visualization
        vis = img.copy()
        cv2.rectangle(vis, (x1, y1), (x2, y2), (0, 255, 0), 3)
        cv2.putText(
            vis, f"Plate: {best_conf:.1%}",
            (x1, max(15, y1 - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2,
        )

        stage = PipelineStage(
            id="plate_detection",
            title="Plate Detection (YOLOv8)",
            stage_number=stage_offset + 1,
            description=f"YOLOv8 detected plate region at [{x1},{y1},{x2},{y2}] with {best_conf:.1%} confidence. Bounding box padded by 12% to capture edge characters.",
            algorithm="YOLOv8 (CSPDarknet backbone, PANet neck, anchor-free decoupled head)",
            parameters={"confidence_threshold": self.confidence_threshold, "iou_threshold": self.iou_threshold},
            metrics={"confidence": round(best_conf, 4), "bbox": [int(x1), int(y1), int(x2), int(y2)]},
            image=vis.copy(),
            base64_preview=_encode_image_base64(vis),
        )
        return plate_crop, detection_info, stage

    def _detect_contour(
        self,
        img: np.ndarray,
        stage_offset: int,
    ) -> Tuple[Optional[np.ndarray], Optional[Dict[str, Any]], Optional[PipelineStage]]:
        """Classical contour-based plate detection fallback."""
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        blurred = cv2.bilateralFilter(gray, 11, 17, 17)
        edges = cv2.Canny(blurred, 30, 200)

        contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        contours = sorted(contours, key=cv2.contourArea, reverse=True)[:30]

        plate_contour = None
        for cnt in contours:
            peri = cv2.arcLength(cnt, True)
            approx = cv2.approxPolyDP(cnt, 0.018 * peri, True)
            if len(approx) == 4:
                # Check aspect ratio (plates are typically 2:1 to 5:1)
                x, y, w_box, h_box = cv2.boundingRect(approx)
                ar = w_box / max(h_box, 1)
                if 1.5 < ar < 6.0 and w_box > 60:
                    plate_contour = approx
                    break

        if plate_contour is None:
            h, w = img.shape[:2]
            aspect = w / max(h, 1)
            # If the entire input image is already a plate crop (e.g. width/height ratio 1.5 to 6.5)
            if 1.5 <= aspect <= 6.5 and w >= 100 and h >= 25:
                plate_crop = img.copy()
                vis = img.copy()
                cv2.rectangle(vis, (2, 2), (w - 2, h - 2), (0, 255, 0), 2)
                stage = PipelineStage(
                    id="plate_detection",
                    title="Plate Detection (Full Frame)",
                    stage_number=stage_offset + 1,
                    description=f"Input image matches standard license plate aspect ratio ({w}x{h}, {aspect:.1f}:1). Using full frame.",
                    algorithm="Aspect Ratio Verification & Full Frame Ingestion",
                    metrics={"confidence": 0.85, "bbox": [0, 0, w, h], "method": "full_frame"},
                    image=vis.copy(),
                    base64_preview=_encode_image_base64(vis),
                )
                return plate_crop, {"bbox": [0, 0, w, h], "confidence": 0.85, "method": "full_frame"}, stage

            # No plate detected in image
            vis = img.copy()
            stage = PipelineStage(
                id="plate_detection",
                title="Plate Detection (No Plate Found)",
                stage_number=stage_offset + 1,
                description="Neither YOLO deep learning nor morphological contour filters detected a valid vehicle license plate in this image.",
                algorithm="YOLOv8 + Canny Contour Analysis",
                metrics={"confidence": 0.0, "plate_detected": False},
                image=vis.copy(),
                base64_preview=_encode_image_base64(vis),
            )
            return None, None, stage

        x, y, w_box, h_box = cv2.boundingRect(plate_contour)
        pad = int(max(w_box, h_box) * 0.1)
        h_img, w_img = img.shape[:2]
        x1 = max(0, x - pad)
        y1 = max(0, y - pad)
        x2 = min(w_img, x + w_box + pad)
        y2 = min(h_img, y + h_box + pad)

        plate_crop = img[y1:y2, x1:x2]

        vis = img.copy()
        cv2.drawContours(vis, [plate_contour], -1, (0, 255, 0), 3)
        cv2.rectangle(vis, (x1, y1), (x2, y2), (255, 0, 0), 2)

        stage = PipelineStage(
            id="plate_detection",
            title="Plate Detection (Contour Fallback)",
            stage_number=stage_offset + 1,
            description=f"Contour-based detection found rectangular plate region at [{x1},{y1},{x2},{y2}]. Aspect ratio: {w_box/max(h_box,1):.1f}:1.",
            algorithm="Bilateral filter → Canny edges → findContours → approxPolyDP (4-vertex filter)",
            parameters={"epsilon_factor": 0.018, "aspect_ratio_range": "1.5 - 6.0"},
            metrics={"confidence": 0.5, "bbox": [x1, y1, x2, y2], "aspect_ratio": round(w_box / max(h_box, 1), 2)},
            image=vis.copy(),
            base64_preview=_encode_image_base64(vis),
        )
        return plate_crop, {"bbox": [x1, y1, x2, y2], "confidence": 0.5, "method": "contour"}, stage
