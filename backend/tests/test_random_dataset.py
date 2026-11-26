import os
import random
import glob
import urllib.request
import json
import uuid

def test_random_samples():
    base_dir = r"c:\Users\manis\OneDrive\Desktop\imgProcessingProj\dataset"
    
    all_images = []
    
    # 1. Google images
    google_dir = os.path.join(base_dir, "google_images")
    if os.path.exists(google_dir):
        all_images.extend(glob.glob(os.path.join(google_dir, "*.jpg")) + glob.glob(os.path.join(google_dir, "*.png")))
        
    # 2. State-wise OLX images across states
    olx_dir = os.path.join(base_dir, "State-wise_OLX")
    if os.path.exists(olx_dir):
        for state_folder in ["DL", "UP", "GJ", "MH", "KA", "HR", "PB", "WB", "AP", "TS", "RJ", "TN", "KL"]:
            state_path = os.path.join(olx_dir, state_folder)
            if os.path.exists(state_path):
                imgs = glob.glob(os.path.join(state_path, "*.jpg")) + glob.glob(os.path.join(state_path, "*.png"))
                if imgs:
                    all_images.extend(imgs)

    print(f"Total available dataset images found: {len(all_images)}")
    
    random.seed(999) # Seed for reproducible random pick
    selected = random.sample(all_images, min(len(all_images), 10))
    
    print(f"\n=======================================================")
    print(f" TESTING {len(selected)} RANDOM REAL-WORLD DATASET SAMPLES")
    print(f"=======================================================\n")
    
    server_url = "http://127.0.0.1:8000/api/anpr/image"
    
    for idx, img_path in enumerate(selected, 1):
        filename = os.path.basename(img_path)
        folder = os.path.basename(os.path.dirname(img_path))
        
        with open(img_path, "rb") as f:
            file_bytes = f.read()
            
        boundary = uuid.uuid4().hex
        content_type = f"multipart/form-data; boundary={boundary}"
        
        body = (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            f"Content-Type: image/jpeg\r\n\r\n"
        ).encode("utf-8") + file_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")
        
        req = urllib.request.Request(
            server_url,
            data=body,
            headers={
                "Content-Type": content_type,
                "Content-Length": str(len(body)),
            },
            method="POST",
        )
        
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                res = data.get("data", {})
                
                status = res.get("processing_status")
                plate = res.get("plate_text_normalized") or res.get("plate_number")
                raw = res.get("plate_text_raw")
                conf = res.get("overall_confidence", 0)
                detector_conf = res.get("detector_confidence", 0)
                ocr_conf = res.get("ocr_confidence", 0)
                stages = len(res.get("pipeline_stages", []))
                validation = res.get("validation", {})
                is_valid = validation.get("is_valid", False)
                state_name = validation.get("state_name", "Unknown")
                dur = res.get("processing_duration_ms", 0)
                
                print(f"[{idx:02d}] Origin: {folder}/{filename}")
                print(f"     -> Detected Plate: '{plate}' (Raw OCR: '{raw}')")
                print(f"     -> Syntax Valid: {is_valid} ({state_name}) | Status: {status}")
                print(f"     -> Confidence: Overall={conf*100:.1f}%, Det={detector_conf*100:.1f}%, OCR={ocr_conf*100:.1f}%")
                print(f"     -> Speed: {dur}ms | Pipeline Stages: {stages}")
                print(f"     -> Crop URL: {res.get('plate_crop_url')}")
                print("-" * 55)
        except Exception as e:
            print(f"[{idx:02d}] Failed on {folder}/{filename}: {e}")

if __name__ == "__main__":
    test_random_samples()
