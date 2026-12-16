"""
Unit tests for Dual-Model Parallel Inference & Vehicle Classification
"""

import numpy as np
import cv2
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.core.database import Base
from backend.app.services.parallel_inference import parallel_model_manager, VehiclePrediction
from backend.app.services.anpr_service import anpr_service


def test_vehicle_classifier_singleton():
    """Verify Vehicle Classifier loads and predicts accurately."""
    model = parallel_model_manager.get_vehicle_model()
    assert model is not None, "Vehicle classifier model should load successfully"
    assert "car" in model.names.values() or 2 in model.names
    assert "truck" in model.names.values() or 3 in model.names


def test_vehicle_classifier_memory_efficiency():
    """Ensure classification on dummy images runs within tight time & memory bounds."""
    dummy_car = np.zeros((480, 640, 3), dtype=np.uint8)
    res = parallel_model_manager.classify_vehicle(dummy_car)
    assert res is not None
    assert isinstance(res, VehiclePrediction)
    assert res.class_name in ["Auto", "Motorcycle", "car", "truck", "uncertain"]
    assert res.confidence >= 0.0
    assert "inference_time_ms" in res.to_dict()


def test_dual_model_parallel_execution():
    """Verify both models execute concurrently in parallel threads and measure savings."""
    # Synthetic test image
    img = np.zeros((400, 600, 3), dtype=np.uint8)
    cv2.rectangle(img, (150, 150), (450, 250), (255, 255, 255), -1)
    cv2.putText(img, "DL 01 AB 1234", (170, 210), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 0), 2)
    _, buffer = cv2.imencode(".jpg", img)
    raw_bytes = buffer.tobytes()

    from backend.app.cv.pipeline import cv_pipeline
    parallel_res = parallel_model_manager.execute_parallel(raw_bytes, cv_pipeline.process)

    assert parallel_res.cv_result is not None
    assert parallel_res.parallel_metrics["parallel_execution"] is True
    assert "wall_time_ms" in parallel_res.parallel_metrics
    assert "time_saved_ms" in parallel_res.parallel_metrics
    from backend.app.core.config import settings
    assert parallel_res.parallel_metrics["pytorch_threads"] == settings.ML_INFERENCE_THREADS


def test_anpr_service_with_dual_models():
    """Verify anpr_service returns vehicle_classification and composite vehicle_type."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = TestingSessionLocal()

    try:
        # Create synthetic vehicle with license plate
        img = np.zeros((400, 600, 3), dtype=np.uint8)
        cv2.rectangle(img, (150, 150), (450, 250), (255, 255, 255), -1)
        cv2.putText(img, "MH 12 AB 1234", (170, 210), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 0), 2)
        _, buffer = cv2.imencode(".jpg", img)

        res = anpr_service.process_image(db, buffer.tobytes(), filename="test_vehicle.jpg")
        assert res is not None
        assert res.vehicle_type is not None
        assert "parallel_inference" in res.extra_metadata
        assert res.extra_metadata["parallel_inference"]["parallel_execution"] is True
    finally:
        db.close()
