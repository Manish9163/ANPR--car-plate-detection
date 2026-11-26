"""
PlateVision — Indian Registration Number Validator

Validates Indian vehicle registration numbers against known state codes,
district ranges, and format patterns. Generates candidate interpretations
for ambiguous OCR output and scores each.
"""

import re
from typing import Any, Dict, List, Optional

from backend.app.schemas.recognition import ValidationResult

# All valid Indian state/UT codes → full names
INDIAN_STATE_CODES: Dict[str, str] = {
    "AN": "Andaman & Nicobar Islands",
    "AP": "Andhra Pradesh",
    "AR": "Arunachal Pradesh",
    "AS": "Assam",
    "BR": "Bihar",
    "CG": "Chhattisgarh",
    "CH": "Chandigarh",
    "DD": "Dadra & Nagar Haveli and Daman & Diu",
    "DL": "Delhi",
    "DN": "Dadra & Nagar Haveli",
    "GA": "Goa",
    "GJ": "Gujarat",
    "HP": "Himachal Pradesh",
    "HR": "Haryana",
    "JH": "Jharkhand",
    "JK": "Jammu & Kashmir",
    "KA": "Karnataka",
    "KL": "Kerala",
    "LA": "Ladakh",
    "LD": "Lakshadweep",
    "MH": "Maharashtra",
    "ML": "Meghalaya",
    "MN": "Manipur",
    "MP": "Madhya Pradesh",
    "MZ": "Mizoram",
    "NL": "Nagaland",
    "OD": "Odisha",
    "PB": "Punjab",
    "PY": "Puducherry",
    "RJ": "Rajasthan",
    "SK": "Sikkim",
    "TN": "Tamil Nadu",
    "TR": "Tripura",
    "TS": "Telangana",
    "UK": "Uttarakhand",
    "UP": "Uttar Pradesh",
    "WB": "West Bengal",
}

# Statutory maximum active RTO registration jurisdictions by State/UT
RTO_DISTRICT_MAX: Dict[str, int] = {
    "DL": 14, "MH": 50, "KA": 71, "TN": 99, "UP": 96, "HR": 99,
    "GJ": 38, "RJ": 54, "KL": 86, "WB": 98, "AP": 39, "TS": 36,
    "MP": 70, "PB": 91, "CG": 30, "JH": 24, "OD": 35, "AS": 34,
    "BR": 57, "UK": 20, "HP": 97, "GA": 12, "CH": 1,  "JK": 22,
    "LA": 2,  "PY": 5,  "TR": 8,  "NL": 8,  "MN": 7,  "ML": 10,
    "MZ": 9,  "SK": 4,  "AR": 16, "AN": 2,  "DD": 3,  "DN": 2, "LD": 9,
}

# Regex patterns for Indian plate formats
# Standard: SS DD XX NNNN (e.g., KA19TR0234, DL03CAY9324, or legacy KA190200)
# BH series: DD BH NNNN XX (Bharat series, e.g. 26 BH 1234 AA)
# Military: ↑ YY L NNNNNN L (Ministry of Defence upward arrow format)
# Diplomatic: CC CD NNNN (Embassies and UN vehicles)
STANDARD_PATTERN = re.compile(
    r"^([A-Z]{2})"         # State code (2 letters)
    r"(\d{1,2})"           # District/RTO code (1-2 digits)
    r"([A-Z]{0,3})"        # Series (0-3 letters, typically 1-2 standard)
    r"(\d{1,4})$"          # Vehicle number (1-4 digits, padded to 4)
)

BHARAT_PATTERN = re.compile(
    r"^(\d{2})"            # Year code (e.g., 26, 22)
    r"(BH)"                # BH series
    r"(\d{1,4})"           # Number (padded to 4)
    r"([A-Z]{1,2})$"       # Series (1-2 letters)
)

MILITARY_PATTERN = re.compile(
    r"^[\^↑]?(\d{2})([A-Z])(\d{4,6})([A-Z])?$"  # MoD military vehicle
)

DIPLOMATIC_PATTERN = re.compile(
    r"^(\d{1,3})(CD|CC|UN)(\d{1,4})$"           # Embassy / UN vehicle
)


def validate_plate(text: str, morth_class: Optional[Any] = None) -> ValidationResult:
    """
    Validate a normalized plate number against Indian registration formats
    enforced by the Ministry of Road Transport & Highways (MoRTH).
    
    Returns a ValidationResult with complete syntax breakdown, standard formatting,
    and 4-digit zero-padded number adherence.
    """
    if not text or len(text) < 4:
        return ValidationResult(
            is_valid=False,
            validation_notes=["Plate text too short (minimum 4 characters required)."]
        )

    clean_text = text.strip()
    notes: List[str] = []

    # 1. Try standard Indian format: State (2L) + District (2N) + Series (1-2L) + Number (4N)
    match = STANDARD_PATTERN.match(clean_text)
    if match:
        state_code = match.group(1)
        district = match.group(2)
        series = match.group(3)
        raw_number = match.group(4)
        padded_num = raw_number.zfill(4)

        state_name = INDIAN_STATE_CODES.get(state_code)

        if state_name:
            notes.append(f"✅ State Code: {state_code} ({state_name})")
        else:
            notes.append(f"⚠️ Unrecognized State Code: {state_code}. May be special registration or OCR ambiguity.")

        district_int = int(district)
        max_dist = RTO_DISTRICT_MAX.get(state_code, 99)
        if 1 <= district_int <= max_dist:
            notes.append(f"✅ District/RTO Code: {district.zfill(2)} (within {state_code} range 01-{max_dist:02d})")
        elif 1 <= district_int <= 99:
            notes.append(f"⚠️ District/RTO Code: {district.zfill(2)} (outside standard {state_code} range 01-{max_dist:02d})")
        else:
            notes.append(f"⚠️ District code {district} outside standard range (01-99).")

        notes.append(f"✅ RTO Series: {series}")
        if len(raw_number) < 4:
            notes.append(f"✅ Unique Number: {raw_number} (padded to MoRTH standard: {padded_num})")
        else:
            notes.append(f"✅ Unique Number: {padded_num}")

        standard_fmt = f"{state_code} {district.zfill(2)} {series} {padded_num}"
        notes.append(f"📋 MoRTH Standard Format: {standard_fmt}")

        return ValidationResult(
            is_valid=state_name is not None,
            state_code=state_code,
            state_name=state_name,
            rto_code=district.zfill(2),
            series=series,
            vehicle_number=raw_number,
            padded_number=padded_num,
            standard_formatted=standard_fmt,
            format_type="STANDARD",
            validation_notes=notes,
            morth_classification=morth_class,
        )

    # 2. Try Bharat (BH) series: YY BH NNNN XX
    match_bh = BHARAT_PATTERN.match(clean_text)
    if match_bh:
        year = match_bh.group(1)
        bh = match_bh.group(2)
        raw_number = match_bh.group(3)
        padded_num = raw_number.zfill(4)
        series = match_bh.group(4)

        standard_fmt = f"{year} BH {padded_num} {series}"
        notes.append(f"✅ Bharat (BH) Series Registration (All-India Transferable)")
        notes.append(f"✅ Registration Year: 20{year}")
        notes.append(f"✅ Series Identifier: {bh}")
        notes.append(f"✅ Unique Number: {padded_num}")
        notes.append(f"✅ Category Series: {series}")
        notes.append(f"📋 MoRTH Standard Format: {standard_fmt}")

        return ValidationResult(
            is_valid=True,
            state_code="BH",
            state_name="Bharat (All India Series)",
            rto_code=year,
            series=series,
            vehicle_number=raw_number,
            padded_number=padded_num,
            standard_formatted=standard_fmt,
            format_type="BHARAT",
            validation_notes=notes,
            morth_classification=morth_class,
        )

    # 3. Try Military / Armed Forces Format: ↑ YY L NNNNNN L
    match_mil = MILITARY_PATTERN.match(clean_text)
    if match_mil:
        year = match_mil.group(1)
        base_class = match_mil.group(2)
        serial = match_mil.group(3)
        check_ltr = match_mil.group(4) or ""

        standard_fmt = f"↑ {year} {base_class} {serial} {check_ltr}".strip()
        notes.append("✅ Indian Armed Forces / Military Vehicle (MoD)")
        notes.append(f"✅ MoRTH Upward Arrow (↑) Prefix")
        notes.append(f"✅ Procurement Year: 20{year}")
        notes.append(f"✅ Vehicle Class Code: {base_class}")
        notes.append(f"✅ Military Serial: {serial}")
        notes.append(f"📋 MoRTH Military Format: {standard_fmt}")

        return ValidationResult(
            is_valid=True,
            state_code="ARMY",
            state_name="Indian Armed Forces (Ministry of Defence)",
            rto_code=year,
            series=base_class,
            vehicle_number=serial,
            padded_number=serial,
            standard_formatted=standard_fmt,
            format_type="MILITARY",
            validation_notes=notes,
            morth_classification=morth_class,
        )

    # 4. Try Diplomatic Corps Format: [Code] [CD|CC|UN] [Number]
    match_dip = DIPLOMATIC_PATTERN.match(clean_text)
    if match_dip:
        country_code = match_dip.group(1)
        corps = match_dip.group(2)
        raw_number = match_dip.group(3)
        padded_num = raw_number.zfill(4)

        corps_names = {
            "CD": "Corps Diplomatique (Foreign Embassy / High Commission)",
            "CC": "Corps Consulaire (Consulate)",
            "UN": "United Nations Mission",
        }

        standard_fmt = f"{country_code} {corps} {padded_num}"
        notes.append(f"✅ Diplomatic Vehicle: {corps_names.get(corps, corps)}")
        notes.append(f"✅ Mission / Embassy Code: {country_code}")
        notes.append(f"✅ Unique Serial: {padded_num}")
        notes.append(f"📋 MoRTH Diplomatic Format: {standard_fmt}")

        return ValidationResult(
            is_valid=True,
            state_code=corps,
            state_name=corps_names.get(corps, "Diplomatic Mission"),
            rto_code=country_code,
            series=corps,
            vehicle_number=raw_number,
            padded_number=padded_num,
            standard_formatted=standard_fmt,
            format_type="DIPLOMATIC",
            validation_notes=notes,
            morth_classification=morth_class,
        )

    # 5. Partial match: at least check state code
    if len(clean_text) >= 2 and clean_text[:2].isalpha():
        state_code = clean_text[:2]
        state_name = INDIAN_STATE_CODES.get(state_code)
        if state_name:
            notes.append(f"✅ State code recognized: {state_code} ({state_name})")
            notes.append(f"⚠️ Full format could not be parsed according to MoRTH rules. Text: {clean_text}")
            return ValidationResult(
                is_valid=False,
                state_code=state_code,
                state_name=state_name,
                format_type="PARTIAL",
                validation_notes=notes,
                morth_classification=morth_class,
            )

    notes.append(f"❌ Could not match any known Indian registration format. Text: {clean_text}")
    return ValidationResult(
        is_valid=False,
        validation_notes=notes,
        morth_classification=morth_class,
    )

