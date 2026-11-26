"""
Unit tests for MoRTH Indian License Plate Anatomy & Color Matrix Classification
"""

import numpy as np
# import pytest
from backend.app.ocr.validator import validate_plate
from backend.app.ocr.postprocessor import PostProcessor
from backend.app.cv.color_classifier import morth_classifier
from backend.app.ocr.engine import sort_text_regions_multiline


def test_morth_standard_zero_padding():
    """Verify that numbers with 1-3 digits are padded to 4 digits."""
    val = validate_plate("KA01AB5")
    assert val.is_valid is True
    assert val.state_code == "KA"
    assert val.rto_code == "01"
    assert val.series == "AB"
    assert val.vehicle_number == "5"
    assert val.padded_number == "0005"
    assert val.standard_formatted == "KA 01 AB 0005"
    assert val.format_type == "STANDARD"

    val2 = validate_plate("MH12DE42")
    assert val2.is_valid is True
    assert val2.padded_number == "0042"
    assert val2.standard_formatted == "MH 12 DE 0042"


def test_morth_bharat_series():
    """Verify MoRTH Bharat (BH) series format: YY BH NNNN XX."""
    val = validate_plate("26BH1234AA")
    assert val.is_valid is True
    assert val.state_code == "BH"
    assert val.format_type == "BHARAT"
    assert val.padded_number == "1234"
    assert val.standard_formatted == "26 BH 1234 AA"

    # Single digit BH number should pad to 4 digits
    val_pad = validate_plate("22BH7B")
    assert val_pad.is_valid is True
    assert val_pad.padded_number == "0007"
    assert val_pad.standard_formatted == "22 BH 0007 B"


def test_morth_military_vehicles():
    """Verify MoRTH Military upward arrow (↑) prefix."""
    val = validate_plate("↑21D123456A")
    assert val.is_valid is True
    assert val.format_type == "MILITARY"
    assert val.state_code == "ARMY"
    assert "↑" in val.standard_formatted


def test_morth_diplomatic_corps():
    """Verify Diplomatic (CD, CC, UN) vehicle formats."""
    val = validate_plate("77CD01")
    assert val.is_valid is True
    assert val.format_type == "DIPLOMATIC"
    assert val.rto_code == "77"
    assert val.series == "CD"
    assert val.padded_number == "0001"


def test_morth_color_matrix_private_ice():
    """White background + Dark text -> PRIVATE_ICE."""
    img = np.full((100, 300, 3), 245, dtype=np.uint8)  # White background
    # Add dark text pixels in center
    img[30:70, 40:260] = [15, 15, 15]
    res, _ = morth_classifier.classify(img)
    assert res.vehicle_class == "PRIVATE_ICE"
    assert res.is_commercial is False
    assert res.is_ev is False
    assert res.bg_color_name == "White"


def test_morth_color_matrix_commercial():
    """Yellow background + Dark text -> COMMERCIAL."""
    img = np.full((100, 300, 3), [0, 215, 235], dtype=np.uint8)  # BGR Yellow
    img[30:70, 40:260] = [10, 10, 10]
    res, _ = morth_classifier.classify(img)
    assert res.vehicle_class == "COMMERCIAL"
    assert res.is_commercial is True
    assert res.is_ev is False
    assert res.bg_color_name == "Yellow"


def test_morth_color_matrix_ev():
    """Green background -> PRIVATE_EV / COMMERCIAL_EV."""
    img = np.full((100, 300, 3), [34, 139, 34], dtype=np.uint8)  # BGR Green
    img[30:70, 40:260] = [250, 250, 250]  # White text
    res, _ = morth_classifier.classify(img)
    assert res.vehicle_class == "PRIVATE_EV"
    assert res.is_ev is True
    assert res.bg_color_name == "Green"


def test_morth_hsrp_blue_band_detection():
    """Test blue IND band detection on leftmost 15%."""
    img = np.full((100, 400, 3), 250, dtype=np.uint8)
    # Paint left 15% (60px) with vivid blue (BGR: [210, 80, 20])
    img[:, :55] = [210, 80, 20]
    is_hsrp, conf, bbox = morth_classifier.detect_hsrp_blue_band(img)
    assert is_hsrp is True
    assert conf > 0.5


def test_multiline_ocr_top_to_bottom_sorting():
    """
    Test two-line plate sorting:
    Top line: 'MH' at x=20, y=10; '12' at x=80, y=12
    Bottom line: 'DE' at x=20, y=60; '1433' at x=80, y=62
    Must be read in order: MH, 12, DE, 1433.
    """
    dets = [
        # bottom line first in input list
        ([[20, 60], [60, 60], [60, 90], [20, 90]], "DE", 0.95),
        ([[80, 62], [140, 62], [140, 92], [80, 92]], "1433", 0.96),
        # top line next in input list
        ([[80, 12], [120, 12], [120, 42], [80, 42]], "12", 0.94),
        ([[20, 10], [60, 10], [60, 40], [20, 40]], "MH", 0.98),
    ]

    sorted_dets = sort_text_regions_multiline(dets)
    extracted_tokens = [d[1] for d in sorted_dets]
    assert extracted_tokens == ["MH", "12", "DE", "1433"]
