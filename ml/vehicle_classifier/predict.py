"""
Vehicle Classification Inference Service.

Loads the trained YOLOv8 classification model and provides
vehicle type prediction for any input image.

Can also be run standalone to test predictions on images.
"""

import sys
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image
from ultralytics import YOLO

# ─── Configuration ───────────────────────────────────────────────────
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL_PATH = PROJECT_ROOT / "ml" / "vehicle_classifier" / "runs" / "vehicle_cls" / "weights" / "best.pt"

# Class labels (must match training order)
CLASS_LABELS = ["Auto", "Motorcycle", "car", "truck"]


class VehicleClassifier:
    """Wrapper around the trained YOLOv8 classifier for vehicle type prediction."""

    def __init__(self, model_path: Optional[str] = None, device: str = "cpu"):
        """
        Args:
            model_path: Path to the trained .pt model weights.
            device: 'cpu', '0' (GPU 0), 'cuda:0', etc.
        """
        self.model_path = Path(model_path) if model_path else DEFAULT_MODEL_PATH
        if not self.model_path.exists():
            raise FileNotFoundError(
                f"Model not found at {self.model_path}. "
                "Train the model first using `python ml/vehicle_classifier/train.py`."
            )
        self.model = YOLO(str(self.model_path))
        self.device = device
        self.class_names = self.model.names  # Auto-loaded from model
        print(f"[VehicleClassifier] Loaded model: {self.model_path.name}")
        print(f"[VehicleClassifier] Classes: {self.class_names}")

    def predict(self, image, conf_threshold: float = 0.25) -> dict:
        """
        Predict vehicle type from an image.

        Args:
            image: PIL Image, numpy array, or file path string
            conf_threshold: Minimum confidence threshold

        Returns:
            dict with keys:
              - class_name: Predicted vehicle type
              - class_id: Predicted class index
              - confidence: Prediction confidence (0-1)
              - all_scores: Dict of {class_name: confidence} for all classes
        """
        # Run inference
        results = self.model.predict(
            source=image,
            imgsz=224,
            device=self.device,
            verbose=False,
        )

        if not results or len(results) == 0:
            return {
                "class_name": "unknown",
                "class_id": -1,
                "confidence": 0.0,
                "all_scores": {},
            }

        result = results[0]
        probs = result.probs

        # Top-1 prediction
        top1_idx = int(probs.top1)
        top1_conf = float(probs.top1conf)
        class_name = self.class_names[top1_idx]

        # All class scores
        all_scores = {}
        for idx, score in enumerate(probs.data.cpu().numpy()):
            all_scores[self.class_names[idx]] = round(float(score), 4)

        # Apply confidence threshold
        if top1_conf < conf_threshold:
            class_name = "uncertain"

        return {
            "class_name": class_name,
            "class_id": top1_idx,
            "confidence": round(top1_conf, 4),
            "all_scores": all_scores,
        }

    def predict_batch(self, images: list, conf_threshold: float = 0.25) -> list:
        """Predict vehicle types for a batch of images."""
        return [self.predict(img, conf_threshold) for img in images]


# ─── Standalone CLI ──────────────────────────────────────────────────
def main():
    """CLI for testing predictions."""
    if len(sys.argv) < 2:
        print("Usage: python predict.py <image_path> [image_path_2] ...")
        print("       python predict.py --test-all <directory>")
        sys.exit(1)

    classifier = VehicleClassifier()

    if sys.argv[1] == "--test-all":
        # Test on all images in a directory
        test_dir = Path(sys.argv[2])
        if not test_dir.exists():
            print(f"[ERROR] Directory not found: {test_dir}")
            sys.exit(1)

        correct = 0
        total = 0
        for class_dir in sorted(test_dir.iterdir()):
            if not class_dir.is_dir():
                continue
            true_label = class_dir.name
            for img_file in sorted(class_dir.iterdir()):
                if img_file.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}:
                    result = classifier.predict(str(img_file))
                    pred = result["class_name"]
                    conf = result["confidence"]
                    is_correct = pred.lower() == true_label.lower()
                    correct += int(is_correct)
                    total += 1
                    status = "✓" if is_correct else "✗"
                    print(f"  {status} {img_file.name:40s} → {pred:12s} ({conf:.2%})  [true: {true_label}]")

        if total > 0:
            print(f"\nAccuracy: {correct}/{total} = {correct/total:.2%}")
    else:
        # Predict on individual images
        for img_path in sys.argv[1:]:
            p = Path(img_path)
            if not p.exists():
                print(f"[ERROR] File not found: {p}")
                continue
            result = classifier.predict(str(p))
            print(f"\n{'='*50}")
            print(f"  Image: {p.name}")
            print(f"  Prediction: {result['class_name']}")
            print(f"  Confidence: {result['confidence']:.2%}")
            print(f"  All scores:")
            for cls, score in sorted(result["all_scores"].items(), key=lambda x: -x[1]):
                bar = "█" * int(score * 30)
                print(f"    {cls:12s}: {score:.2%}  {bar}")
            print(f"{'='*50}")


if __name__ == "__main__":
    main()
