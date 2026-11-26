"""
Train a YOLOv8 Classification model on the prepared vehicle dataset.

Classes: Auto (Rickshaw), Motorcycle, car, truck
Model:   yolov8n-cls (nano — fast training, good for small datasets)

Usage:
    python ml/vehicle_classifier/train.py
"""

import os
import sys
from pathlib import Path
from ultralytics import YOLO

# ─── Configuration ───────────────────────────────────────────────────
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATASET_DIR = PROJECT_ROOT / "ml" / "vehicle_classifier" / "dataset_prepared"
OUTPUT_DIR = PROJECT_ROOT / "ml" / "vehicle_classifier" / "runs"

# Training hyperparameters
MODEL_NAME = "yolov8n-cls.pt"  # Nano classification model (pretrained on ImageNet)
EPOCHS = 50
IMG_SIZE = 224
BATCH_SIZE = 16  # Smaller batch for CPU training
PATIENCE = 10  # Early stopping patience
WORKERS = 2
DEVICE = "cpu"  # No CUDA GPU available


def train():
    """Main training entry point."""
    
    # Verify dataset exists
    if not DATASET_DIR.exists():
        print("[ERROR] Dataset not found. Run prepare_dataset.py first!")
        print(f"  Expected path: {DATASET_DIR}")
        sys.exit(1)

    # Verify train split has data
    train_dir = DATASET_DIR / "train"
    if not train_dir.exists() or not any(train_dir.iterdir()):
        print("[ERROR] Train directory is empty. Run prepare_dataset.py first!")
        sys.exit(1)

    # Count classes
    classes = sorted([d.name for d in train_dir.iterdir() if d.is_dir()])
    print(f"\n{'='*60}")
    print(f"YOLOV8 VEHICLE CLASSIFIER TRAINING")
    print(f"{'='*60}")
    print(f"  Classes:    {classes}")
    print(f"  Model:      {MODEL_NAME}")
    print(f"  Epochs:     {EPOCHS}")
    print(f"  Image Size: {IMG_SIZE}px")
    print(f"  Batch Size: {BATCH_SIZE}")
    print(f"  Dataset:    {DATASET_DIR}")
    print(f"  Output:     {OUTPUT_DIR}")
    print(f"{'='*60}\n")

    # Load pretrained model
    model = YOLO(MODEL_NAME)

    # Train
    results = model.train(
        data=str(DATASET_DIR),
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH_SIZE,
        patience=PATIENCE,
        workers=WORKERS,
        device=DEVICE,
        project=str(OUTPUT_DIR),
        name="vehicle_cls",
        exist_ok=True,
        pretrained=True,
        optimizer="AdamW",
        lr0=0.001,
        lrf=0.01,
        warmup_epochs=3,
        warmup_momentum=0.8,
        weight_decay=0.0005,
        # Data augmentation
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        degrees=10.0,
        translate=0.1,
        scale=0.5,
        shear=2.0,
        flipud=0.0,
        fliplr=0.5,
        erasing=0.1,
        verbose=True,
    )

    print(f"\n{'='*60}")
    print("TRAINING COMPLETE")
    print(f"{'='*60}")
    print(f"  Best model: {OUTPUT_DIR / 'vehicle_cls' / 'weights' / 'best.pt'}")
    print(f"  Last model: {OUTPUT_DIR / 'vehicle_cls' / 'weights' / 'last.pt'}")
    print(f"{'='*60}\n")

    # Validate on test set
    print("Running validation on test set...")
    val_results = model.val(
        data=str(DATASET_DIR),
        split="test",
        imgsz=IMG_SIZE,
        batch=BATCH_SIZE,
    )

    return results


if __name__ == "__main__":
    train()
