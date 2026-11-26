"""
PlateVision — OCR Post-Processor


"""

import re
from typing import Dict, List, Optional, Tuple


# Common OCR character confusions (bidirectional)
LETTER_TO_DIGIT = {
    "O": "0", "I": "1", "L": "1", "Z": "2", "S": "5",
    "B": "8", "G": "6", "T": "7", "A": "4",
}
DIGIT_TO_LETTER = {
    "0": "O", "1": "I", "2": "Z", "4": "A", "5": "S",
    "6": "G", "7": "T", "8": "B",
}

CONFUSION_NEIGHBORS = {
    # Digits
    "0": ["O", "D", "Q", "8"],
    "1": ["I", "T", "L", "J", "7", "3"],
    "2": ["Z"],
    "3": ["8", "1", "5", "9"],
    "4": ["A", "1"],
    "5": ["S", "6"],
    "6": ["G", "5", "8", "C"],
    "7": ["T", "1", "Z"],
    "8": ["B", "0", "3", "9"],
    "9": ["0", "8", "P", "6"],
    # Letters
    "O": ["0", "D", "Q", "C"],
    "D": ["0", "O", "B"],
    "Q": ["0", "O"],
    "C": ["G", "0", "O"],
    "B": ["8", "D", "P"],
    "I": ["1", "T", "L", "J"],
    "L": ["1", "I", "T", "4"],
    "J": ["1", "I", "L"],
    "Z": ["2", "7"],
    "S": ["5", "8"],
    "A": ["4", "H"],
    "G": ["6", "C"],
    "T": ["7", "1", "I", "M"],
    "P": ["R", "B", "F", "9"],
    "R": ["P", "B", "K"],
    "K": ["X", "R", "H"],
    "X": ["K"],
    "Y": ["V", "T"],
    "U": ["V", "W"],
    "V": ["U", "W", "Y"],
    "M": ["W", "N", "H", "T"],
    "W": ["M", "V"],
    "N": ["M", "H"],
    "H": ["N", "M", "A"],
    "E": ["F", "B"],
    "F": ["E", "P"],
}

INDIAN_STATE_CODES = {
    "AN", "AP", "AR", "AS", "BR", "CG", "CH", "DD", "DL", "DN", "GA", "GJ",
    "HP", "HR", "JH", "JK", "KA", "KL", "LA", "LD", "MH", "ML", "MN", "MP",
    "MZ", "NL", "OD", "PB", "PY", "RJ", "SK", "TN", "TR", "TS", "UK", "UP", "WB",
}

STATE_CONFUSIONS = {
    # Tamil Nadu
    "WN": "TN", "W1": "TN", "TW": "TN", "RN": "TN", "TH": "TN", "1N": "TN",
    # Maharashtra
    "HH": "MH", "AH": "MH", "4H": "MH", "NH": "MH", "M1": "MH", "MR": "MH", "VH": "MH",
    "MO": "MH", "IO": "MH", "10": "MH", "MD": "MH", "M0": "MH",
    # Delhi
    "0L": "DL", "1L": "DL", "OI": "DL", "O4": "DL", "D1": "DL", "DR": "DL", "DL": "DL", "EL": "DL", "OL": "DL",
    # Karnataka & Kerala
    "K4": "KA", "K1": "KL", "K0": "KL", "O5": "KL", "05": "KL", "4L": "KL",
    # Haryana
    "4R": "HR", "H1": "HR", "HA": "HR", "HB": "HR",
    # West Bengal
    "VV": "WB", "W8": "WB", "NB": "WB", "MB": "WB",
    # Gujarat
    "G1": "GJ", "G0": "GJ", "6J": "GJ", "CJ": "GJ",
    # Uttar Pradesh & Uttarakhand
    "UI": "UP", "U9": "UP", "UR": "UK", "0P": "UP", "1P": "UP", "VP": "UP",
    # Assam
    "ZS": "AS", "A5": "AS", "4S": "AS",
    # Rajasthan, J&K, Andhra, Telangana, Punjab, Odisha, Chandigarh, Bihar
    "RI": "RJ", "R1": "RJ", "1K": "JK", "A9": "AP", "A0": "AP", "4P": "AP",
    "T5": "TS", "7S": "TS", "P8": "PB", "P1": "PB", "OS": "OD", "O0": "OD", "JO": "OD", "0D": "OD",
    "CH": "CH", "C4": "CH", "GH": "CH", "BR": "BR", "8R": "BR", "B1": "BR",
}


def correct_state_code(st: str) -> str:
    """Correct frequent OCR misrecognitions of Indian state codes."""
    if st in INDIAN_STATE_CODES:
        return st
    if st in STATE_CONFUSIONS:
        return STATE_CONFUSIONS[st]
    return st


class PostProcessor:
    """
    Normalize and correct OCR output for Indian license plates.

    Indian Format: SS DD XX NNNN
      SS = State code (2 letters)
      DD = District/RTO code (2 digits)
      XX = Series (1-3 letters)
      NNNN = Vehicle number (1-4 digits)
    """

    def normalize(self, raw_text: str) -> str:
        """Basic text normalization: uppercase, strip non-alphanumeric."""
        text = raw_text.upper()
        text = re.sub(r"[^A-Z0-9]", "", text)
        return text

    def resolve_confusions(self, text: str) -> str:
        """
        Position-aware confusion resolution for Indian plates.
        Searches for state codes, cleans district/series/number, and extracts
        the true plate number without surrounding subtext/stickers.
        """
        # Clean up whitespace and non-alphanumeric
        t_clean = text.upper().strip()
        t_clean = re.sub(r"^(?:IND|INO|1ND)[\s\.\-]+", "", t_clean)

        raw_joined = re.sub(r"[^A-Z0-9]", "", t_clean)
        if len(raw_joined) < 4:
            return raw_joined

        # Strip 'IND' / 'INO' if stuck at the front of the plate (common on HSRP blue strip)
        if (raw_joined.startswith("IND") or raw_joined.startswith("INO")) and len(raw_joined) > 6:
            raw_joined = raw_joined[3:]

        # Check prefix state confusion (e.g. HH -> MH, 0L -> DL)
        if len(raw_joined) >= 2 and raw_joined[:2] in STATE_CONFUSIONS:
            raw_joined = STATE_CONFUSIONS[raw_joined[:2]] + raw_joined[2:]

        # 1. Look for Military vehicle (MoRTH upward arrow prefix): e.g. ↑21D123456A or ^21D123456A
        mil_match = re.search(r"[\^↑]?(\d{2})([A-Z])(\d{4,6})([A-Z])?", t_clean)
        if mil_match and ("↑" in t_clean or "^" in t_clean):
            return f"↑{mil_match.group(1)}{mil_match.group(2)}{mil_match.group(3)}{mil_match.group(4) or ''}"

        # 2. Look for Bharat (BH) series: e.g., 22BH1234AA or 26BH4AA -> zero pad to 26BH0004AA
        bh_match = re.search(r"(\d{2})BH(\d{1,4})([A-Z]{1,2})", raw_joined)
        if bh_match:
            num_padded = bh_match.group(2).zfill(4)
            return f"{bh_match.group(1)}BH{num_padded}{bh_match.group(3)}"

        # 3. Token-boundary matching if original text had multiple words
        words = [w for w in re.split(r"[\s\-_.:/*]+", t_clean) if w]
        if len(words) >= 3:
            # Check if first word has state code or confusion
            w0 = words[0]
            if len(w0) >= 2 and w0[:2] in STATE_CONFUSIONS:
                w0 = STATE_CONFUSIONS[w0[:2]] + w0[2:]

            # e.g., ['KA', '19', '7R', '02', ...] or ['KA19', 'TR', '02']
            for st in sorted(INDIAN_STATE_CODES):
                if w0.startswith(st):
                    rem = w0[len(st):]
                    rto = rem
                    w_idx = 1
                    if not rto and w_idx < len(words):
                        rto = words[w_idx]
                        w_idx += 1
                    
                    # Clean rto
                    rto_digits = "".join([LETTER_TO_DIGIT.get(c, c) for c in rto if c.isalnum()])
                    if rto_digits and len(rto_digits) <= 2:
                        ser = ""
                        if w_idx < len(words):
                            raw_ser = words[w_idx]
                            # Clean series (e.g. 7R -> TR)
                            ser_chars = []
                            for c in raw_ser:
                                if c == '7':
                                    ser_chars.append('T')
                                elif c in DIGIT_TO_LETTER:
                                    ser_chars.append(DIGIT_TO_LETTER[c])
                                elif c.isalpha():
                                    ser_chars.append(c)
                            ser = "".join(ser_chars)
                            w_idx += 1

                        num = ""
                        if w_idx < len(words):
                            raw_num = words[w_idx]
                            num_chars = [LETTER_TO_DIGIT.get(c, c) for c in raw_num if c.isalnum()]
                            num = "".join(num_chars)[:4]

                        if num:
                            cand = f"{st}{rto_digits.zfill(2)}{ser}{num.zfill(4)}"
                            from backend.app.ocr.validator import validate_plate
                            if validate_plate(cand).is_valid:
                                return cand

        # 3. Position-Aware Search across All Indian State Codes and State Confusions
        candidates = []
        for st in sorted(INDIAN_STATE_CODES):
            pos = 0
            while True:
                pos = raw_joined.find(st, pos)
                if pos == -1:
                    break
                candidates.append((pos, st))
                pos += 1

        for conf_code, correct_code in STATE_CONFUSIONS.items():
            pos = 0
            while True:
                pos = raw_joined.find(conf_code, pos)
                if pos == -1:
                    break
                candidates.append((pos, correct_code))
                pos += 1

        # Sort candidates by earliest appearance in string
        candidates.sort(key=lambda x: x[0])

        from backend.app.ocr.validator import validate_plate

        for pos, st in candidates:
            sub = raw_joined[pos+2:]
            if len(sub) < 2:
                continue

            # Slot 2: District (1-2 digits)
            rto_chars = []
            ptr = 0
            while ptr < len(sub) and len(rto_chars) < 2:
                ch = sub[ptr]
                if ch.isdigit():
                    rto_chars.append(ch)
                    ptr += 1
                elif ch in LETTER_TO_DIGIT:
                    rto_chars.append(LETTER_TO_DIGIT[ch])
                    ptr += 1
                else:
                    break

            if not rto_chars:
                continue
            rto_raw = "".join(rto_chars)

            # Slot 3: Series (0-3 letters)
            rem = sub[ptr:]
            ser_chars = []
            idx = 0
            while idx < len(rem) and len(ser_chars) < 3:
                # If remaining length is <= 4 and characters are digits, stop series
                if (len(rem) - idx) <= 4 and (rem[idx].isdigit() or rem[idx] in ("O", "I", "Z", "S", "B")):
                    break
                ch = rem[idx]
                if ch.isalpha():
                    ser_chars.append(ch)
                    idx += 1
                elif ch in DIGIT_TO_LETTER:
                    ser_chars.append(DIGIT_TO_LETTER[ch])
                    idx += 1
                else:
                    break
            ser_str = "".join(ser_chars)

            # Slot 4: Unique Number (1-4 digits)
            rem2 = rem[idx:]
            num_chars = []
            idx2 = 0
            while idx2 < len(rem2) and len(num_chars) < 4:
                ch = rem2[idx2]
                if ch.isdigit():
                    num_chars.append(ch)
                    idx2 += 1
                elif ch in LETTER_TO_DIGIT:
                    num_chars.append(LETTER_TO_DIGIT[ch])
                    idx2 += 1
                else:
                    break

            if num_chars:
                num_str = "".join(num_chars).zfill(4)
                # Try raw RTO first (e.g. DL3CAY9324), then zfilled (DL03CAY9324)
                rto_variants = [rto_raw] if len(rto_raw) == 2 else [rto_raw, rto_raw.zfill(2)]
                for rto_variant in rto_variants:
                    cand = f"{st}{rto_variant}{ser_str}{num_str}"
                    val = validate_plate(cand)
                    if val.is_valid:
                        return cand

        # 4. Multi-Hypothesis Beam Search: repair single & double character OCR ambiguities
        beam_targets = []
        if candidates:
            for pos, st in candidates:
                beam_targets.append(st + raw_joined[pos+2:])
        else:
            # If no known state code prefix was found, attempt candidate states by mutating first 2 chars
            p0 = raw_joined[:2]
            if len(p0) == 2:
                c0_opts = [p0[0]] + CONFUSION_NEIGHBORS.get(p0[0], [])
                c1_opts = [p0[1]] + CONFUSION_NEIGHBORS.get(p0[1], [])
                for c0 in c0_opts:
                    for c1 in c1_opts:
                        code_cand = correct_state_code(c0 + c1)
                        if code_cand in INDIAN_STATE_CODES:
                            beam_targets.append(code_cand + raw_joined[2:])
            if not beam_targets:
                beam_targets.append(raw_joined)

        for target in beam_targets:
            # 4a. Single-character mutation beam search
            for idx in range(min(len(target), 10)):
                ch = target[idx]
                if ch in CONFUSION_NEIGHBORS:
                    for alt in CONFUSION_NEIGHBORS[ch]:
                        mutated = target[:idx] + alt + target[idx+1:]
                        m_m = re.match(r"^([A-Z]{2}\d{1,2}[A-Z]{0,3})(\d{1,3})$", mutated)
                        if m_m:
                            mutated = f"{m_m.group(1)}{m_m.group(2).zfill(4)}"
                        val_mut = validate_plate(mutated)
                        if val_mut.is_valid:
                            return mutated

            # 4b. Double-character mutation beam search (bounded to top 40 combinations)
            ambig_indices = [i for i in range(min(len(target), 10)) if target[i] in CONFUSION_NEIGHBORS]
            combos_tested = 0
            for i_idx, i in enumerate(ambig_indices):
                if combos_tested > 40:
                    break
                for j in ambig_indices[i_idx + 1:]:
                    if combos_tested > 40:
                        break
                    ch_i, ch_j = target[i], target[j]
                    for alt_i in CONFUSION_NEIGHBORS[ch_i][:2]:
                        for alt_j in CONFUSION_NEIGHBORS[ch_j][:2]:
                            combos_tested += 1
                            mut = list(target)
                            mut[i] = alt_i
                            mut[j] = alt_j
                            mutated = "".join(mut)
                            m_m = re.match(r"^([A-Z]{2}\d{1,2}[A-Z]{0,3})(\d{1,3})$", mutated)
                            if m_m:
                                mutated = f"{m_m.group(1)}{m_m.group(2).zfill(4)}"
                            val_mut = validate_plate(mutated)
                            if val_mut.is_valid:
                                return mutated

        # 5. Fallback: classic positional substitution on raw string
        corrected = list(raw_joined)
        for i in range(min(2, len(corrected))):
            if corrected[i] in DIGIT_TO_LETTER:
                corrected[i] = DIGIT_TO_LETTER[corrected[i]]

        for i in range(2, min(4, len(corrected))):
            if corrected[i] in LETTER_TO_DIGIT:
                corrected[i] = LETTER_TO_DIGIT[corrected[i]]

        fallback_str = "".join(corrected)

        # If fallback string matches standard format with <4 digits, pad to 4
        m_pad = re.match(r"^([A-Z]{2}\d{2}[A-Z]{0,3})(\d{1,3})$", fallback_str)
        if m_pad:
            fallback_str = f"{m_pad.group(1)}{m_pad.group(2).zfill(4)}"

        return fallback_str

    def process(self, raw_text: str) -> Tuple[str, str]:
        """
        Full post-processing pipeline.
        Returns: (normalized_text, confusion_resolved_text)
        """
        normalized = self.normalize(raw_text)
        resolved = self.resolve_confusions(raw_text)
        return normalized, resolved
