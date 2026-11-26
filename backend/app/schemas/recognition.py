from typing import Any, Dict, List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

class BoundingBox(BaseModel):
    xmin: int
    ymin: int
    xmax: int
    ymax: int
    confidence: float

class MoRTHClassification(BaseModel):
    vehicle_class: str = "PRIVATE_ICE"
    vehicle_class_name: str = "Private Passenger Vehicle (ICE)"
    bg_color_name: str = "White"
    bg_color_hex: str = "#F8FAFC"
    text_color_name: str = "Black"
    text_color_hex: str = "#09090B"
    key_use_case: str = "Standard passenger cars & personal two-wheelers"
    hsrp_detected: bool = False
    hsrp_confidence: float = 0.0
    is_commercial: bool = False
    is_ev: bool = False
    classification_confidence: float = 0.0

class ValidationResult(BaseModel):
    is_valid: bool
    state_code: Optional[str] = None
    state_name: Optional[str] = None
    rto_code: Optional[str] = None
    series: Optional[str] = None
    vehicle_number: Optional[str] = None
    padded_number: Optional[str] = None
    standard_formatted: Optional[str] = None
    format_type: Optional[str] = None
    validation_notes: List[str] = []
    morth_classification: Optional[MoRTHClassification] = None

class PipelineStageInfo(BaseModel):
    id: str
    title: str
    stage_number: int
    description: str
    algorithm: str
    parameters: Dict[str, Any] = {}
    metrics: Dict[str, Any] = {}
    image_url: Optional[str] = None
    base64_preview: Optional[str] = None

class VehicleClassificationResult(BaseModel):
    class_name: str
    display_name: str
    class_id: int
    confidence: float
    all_scores: Dict[str, float] = {}
    inference_time_ms: float = 0.0

class BrandClassification(BaseModel):
    brand_name: str
    brand_confidence: float
    is_logo_detected: bool
    detection_status: str
    logo_crop_url: Optional[str] = None
    logo_bbox: Optional[Dict[str, int]] = None
    notes: Optional[str] = None

class RecognitionResponse(BaseModel):
    id: str
    user_id: Optional[str] = None
    plate_text_raw: Optional[str] = None
    plate_text_normalized: Optional[str] = None
    overall_confidence: float = 0.0
    detector_confidence: float = 0.0
    ocr_confidence: float = 0.0
    processing_status: str
    processing_duration_ms: float
    source_type: str
    original_filename: Optional[str] = None
    original_image_url: Optional[str] = None
    plate_crop_url: Optional[str] = None
    enhanced_plate_url: Optional[str] = None
    pipeline_stages: List[PipelineStageInfo] = []
    validation: Optional[ValidationResult] = None
    morth_classification: Optional[MoRTHClassification] = None
    vehicle_type: Optional[str] = None
    vehicle_body_type: Optional[str] = None
    vehicle_classification: Optional[VehicleClassificationResult] = None
    brand: Optional[BrandClassification] = None
    is_hsrp: bool = False
    bounding_box: Optional[BoundingBox] = None
    extra_metadata: Dict[str, Any] = {}
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class RecognitionListItem(BaseModel):
    id: str
    plate_text_raw: Optional[str] = None
    plate_text_normalized: Optional[str] = None
    overall_confidence: float
    processing_status: str
    processing_duration_ms: float
    source_type: str
    original_filename: Optional[str] = None
    original_image_url: Optional[str] = None
    plate_crop_url: Optional[str] = None
    state_name: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class PaginatedRecognitionResponse(BaseModel):
    success: bool = True
    data: List[RecognitionListItem]
    meta: Dict[str, Any]

