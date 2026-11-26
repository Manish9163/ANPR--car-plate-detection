"""
Prepare the carDataset for YOLOv8 Classification Training.

This script:
1. Reads raw images from carDataset/car/{Auto, Motorcycle, car, truck}
2. Validates each image (skips corrupt/unreadable files)
3. Splits into train/val/test (70/20/10)
4. Copies images into YOLOv8 classification directory structure:
      dataset_prepared/
        train/
          Auto/
          Motorcycle/
          car/
          truck/
        val/
          Auto/
          ...
        test/
          Auto/
          ...
"""

import os
import sys
import shutil
import random
from pathlib import Path
from PIL import Image

# ─── Configuration ───────────────────────────────────────────────────
PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DATASET = PROJECT_ROOT / "carDataset" / "car"
PREPARED_DIR = PROJECT_ROOT / "ml" / "vehicle_classifier" / "dataset_prepared"

CLASSES = ["Auto", "Motorcycle", "car", "truck"]
SPLIT_RATIOS = {"train": 0.70, "val": 0.20, "test": 0.10}
SEED = 42
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tiff"}


def validate_image(path: Path) -> bool:
    """Check if an image file is valid and can be opened."""
    try:
        with Image.open(path) as img:
            img.verify()
        return True
    except Exception:
        return False


def sanitize_filename(name: str) -> str:
    """Remove spaces and special chars from filenames for compatibility."""
    return name.replace(" ", "_").replace("(", "").replace(")", "")


def prepare():
    random.seed(SEED)

    # Clean previous preparation
    if PREPARED_DIR.exists():
        print(f"[INFO] Removing existing prepared dataset at {PREPARED_DIR}")
        shutil.rmtree(PREPARED_DIR)

    # Create directory structure
    for split in SPLIT_RATIOS:
        for cls in CLASSES:
            (PREPARED_DIR / split / cls).mkdir(parents=True, exist_ok=True)

    stats = {split: {cls: 0 for cls in CLASSES} for split in SPLIT_RATIOS}
    skipped = 0

    for cls in CLASSES:
        cls_dir = RAW_DATASET / cls
        if not cls_dir.exists():
            print(f"[WARN] Class directory not found: {cls_dir}")
            continue

        # Gather all valid images
        all_images = []
        for f in sorted(cls_dir.iterdir()):
            if f.suffix.lower() in IMAGE_EXTENSIONS:
                if validate_image(f):
                    all_images.append(f)
                else:
                    print(f"  [SKIP] Corrupt image: {f.name}")
                    skipped += 1

        # Shuffle and split
        random.shuffle(all_images)
        n = len(all_images)
        n_train = int(n * SPLIT_RATIOS["train"])
        n_val = int(n * SPLIT_RATIOS["val"])

        splits = {
            "train": all_images[:n_train],
            "val": all_images[n_train : n_train + n_val],
            "test": all_images[n_train + n_val :],
        }

        for split_name, images in splits.items():
            for img_path in images:
                safe_name = sanitize_filename(img_path.name)
                dest = PREPARED_DIR / split_name / cls / safe_name
                shutil.copy2(img_path, dest)
                stats[split_name][cls] += 1

        print(f"[OK] {cls}: {n} valid images -> "
              f"train={len(splits['train'])}, "
              f"val={len(splits['val'])}, "
              f"test={len(splits['test'])}")

    # Summary
    print("\n" + "=" * 60)
    print("DATASET PREPARATION SUMMARY")
    print("=" * 60)
    total = 0
    for split in SPLIT_RATIOS:
        split_total = sum(stats[split].values())
        total += split_total
        print(f"  {split:6s}: {split_total:5d} images  |  "
              + "  ".join(f"{cls}: {stats[split][cls]}" for cls in CLASSES))
    print(f"  {'TOTAL':6s}: {total:5d} images")
    print(f"  Skipped (corrupt): {skipped}")
    print(f"\n  Output: {PREPARED_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    prepare()
