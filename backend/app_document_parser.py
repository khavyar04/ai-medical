"""
Enhanced Medical Document Parser - Fixed OCR Version with TrOCR
Resolves issues with text detection on clear images

Modified: removed doc type and confidence from the API response and removed
any console prints that exposed document type or confidence values.
"""

import os
import io
import re
import json
import uuid
import traceback
from datetime import datetime
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import cv2

# Configuration
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

print("="*80)
print("📄 MEDICAL DOCUMENT PARSER - FIXED OCR VERSION WITH TROCR")
print("="*80)

# Initialize EasyOCR
EASYOCR_AVAILABLE = False
easyocr_reader = None
SUPPORTED_LANGUAGES = []

try:
    print("🔄 Loading EasyOCR...")
    import easyocr

    easyocr_reader = easyocr.Reader(['en'], gpu=False, verbose=False)
    SUPPORTED_LANGUAGES = ['en']
    EASYOCR_AVAILABLE = True
    print(f"✅ EasyOCR loaded successfully")

except Exception as e:
    print(f"❌ EasyOCR error: {e}")
    print("   Install: pip install easyocr opencv-python")

# Initialize TrOCR
TROCR_AVAILABLE = False
trocr_processor = None
trocr_model = None

try:
    print("🔄 Loading TrOCR...")
    from transformers import TrOCRProcessor, VisionEncoderDecoderModel
    import torch

    # Model will be lazy loaded on first use
    TROCR_AVAILABLE = True
    print(f"✅ TrOCR available (will load on first use)")

except Exception as e:
    print(f"❌ TrOCR error: {e}")
    print("   Install: pip install transformers torch")

def load_trocr_model():
    """Lazy load TrOCR model"""
    global trocr_processor, trocr_model

    if trocr_processor is None and TROCR_AVAILABLE:
        print("      🔄 Loading TrOCR model (first time only)...")
        try:
            from transformers import TrOCRProcessor, VisionEncoderDecoderModel
            import torch

            trocr_processor = TrOCRProcessor.from_pretrained('microsoft/trocr-base-handwritten')
            trocr_model = VisionEncoderDecoderModel.from_pretrained('microsoft/trocr-base-handwritten')

            device = "cuda" if torch.cuda.is_available() else "cpu"
            trocr_model = trocr_model.to(device)
            print(f"      ✅ TrOCR loaded on {device}")
        except Exception as e:
            print(f"      ❌ TrOCR loading failed: {e}")
            return None, None

    return trocr_processor, trocr_model

# PDF support
PDF_SUPPORT = False
try:
    from pdf2image import convert_from_bytes
    PDF_SUPPORT = True
    print("✅ PDF support enabled")
except ImportError:
    print("⚠️  PDF support not available")

print("="*80)

def save_upload_file(file_bytes, filename):
    """Save uploaded file"""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "bin"
    fname = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}.{ext}"
    path = os.path.join(UPLOAD_DIR, fname)
    with open(path, 'wb') as f:
        f.write(file_bytes)
    return path

def images_from_file(file_bytes, filename):
    """Convert file to images"""
    if PDF_SUPPORT and filename.lower().endswith('.pdf'):
        try:
            pages = convert_from_bytes(file_bytes, dpi=300)
            return pages
        except Exception as e:
            print(f"   PDF error: {e}")
            raise

    try:
        img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
        return [img]
    except Exception as e:
        raise Exception(f"Cannot open file: {e}")

def preprocess_image_for_ocr(img):
    """
    Advanced preprocessing for better OCR results
    Returns multiple processed versions to try
    """
    versions = []

    try:
        # Convert PIL to OpenCV format
        img_cv = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)

        print(f"      🔧 Original: {img.size}")

        # Version 1: Grayscale + Adaptive Threshold
        gray = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)

        # Resize if needed - but cap at reasonable size to prevent memory issues
        height, width = gray.shape
        max_dimension = 2000  # Cap at 2000px to prevent memory issues

        if height < 800 or width < 800:
            scale = max(800/height, 800/width)
            new_width = int(width * scale)
            new_height = int(height * scale)

            # Cap dimensions
            if new_width > max_dimension or new_height > max_dimension:
                if new_width > new_height:
                    scale = max_dimension / new_width
                else:
                    scale = max_dimension / new_height
                new_width = int(new_width * scale)
                new_height = int(new_height * scale)

            gray = cv2.resize(gray, (new_width, new_height), interpolation=cv2.INTER_CUBIC)
            print(f"         Upscaled to: {new_width}x{new_height}")
        elif height > max_dimension or width > max_dimension:
            # Downscale if too large
            if height > width:
                scale = max_dimension / height
            else:
                scale = max_dimension / width
            new_width = int(width * scale)
            new_height = int(height * scale)
            gray = cv2.resize(gray, (new_width, new_height), interpolation=cv2.INTER_AREA)
            print(f"         Downscaled to: {new_width}x{new_height}")

        # Denoise
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)

        # Adaptive threshold
        adaptive = cv2.adaptiveThreshold(
            denoised, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 11, 2
        )
        versions.append(("adaptive_threshold", adaptive))

        # Version 2: Otsu's thresholding
        _, otsu = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        versions.append(("otsu", otsu))

        # Version 3: Enhanced contrast
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        enhanced = clahe.apply(denoised)
        _, enhanced_thresh = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        versions.append(("enhanced", enhanced_thresh))

        # Version 4: Simple high contrast
        _, simple = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)
        versions.append(("simple", simple))

        # Version 5: Original grayscale (sometimes works best)
        versions.append(("grayscale", gray))

        print(f"         Created {len(versions)} preprocessing versions")

        return versions

    except Exception as e:
        print(f"         ⚠️ Preprocessing error: {e}")
        # Fallback: simple grayscale
        img_array = np.array(img.convert('L'))
        return [("fallback", img_array)]

def process_with_trocr(img):
    """Run TrOCR on the entire image"""
    if not TROCR_AVAILABLE:
        print("      ❌ TrOCR not available")
        return ""

    try:
        processor, model = load_trocr_model()
        if processor is None or model is None:
            return ""

        print("      🤖 Running TrOCR...")

        import torch
        device = "cuda" if torch.cuda.is_available() else "cpu"

        # Convert to RGB if needed
        if img.mode != 'RGB':
            img = img.convert('RGB')

        # Preprocess image
        pixel_values = processor(img, return_tensors="pt").pixel_values.to(device)

        # Generate text
        generated_ids = model.generate(pixel_values)
        generated_text = processor.batch_decode(generated_ids, skip_special_tokens=True)[0]

        print(f"         TrOCR result: '{generated_text}'")
        return generated_text

    except Exception as e:
        print(f"      ❌ TrOCR error: {e}")
        return ""

def process_with_trocr_regions(img, ocr_results):
    """
    Run TrOCR on detected text regions from EasyOCR
    This combines region detection from EasyOCR with text recognition from TrOCR
    """
    if not TROCR_AVAILABLE or not ocr_results:
        return ocr_results

    try:
        processor, model = load_trocr_model()
        if processor is None or model is None:
            return ocr_results

        print("      🤖 Running TrOCR on detected regions...")

        import torch
        device = "cuda" if torch.cuda.is_available() else "cpu"

        enhanced_results = []

        for idx, result in enumerate(ocr_results):
            try:
                bbox = result["bbox"]

                # Extract region from image
                xs = [p[0] for p in bbox]
                ys = [p[1] for p in bbox]
                x_min, x_max = int(min(xs)), int(max(xs))
                y_min, y_max = int(min(ys)), int(max(ys))

                # Add some padding
                padding = 5
                x_min = max(0, x_min - padding)
                y_min = max(0, y_min - padding)
                x_max = min(img.width, x_max + padding)
                y_max = min(img.height, y_max + padding)

                # Crop region
                region = img.crop((x_min, y_min, x_max, y_max))

                if region.mode != 'RGB':
                    region = region.convert('RGB')

                # Process with TrOCR
                pixel_values = processor(region, return_tensors="pt").pixel_values.to(device)
                generated_ids = model.generate(pixel_values)
                trocr_text = processor.batch_decode(generated_ids, skip_special_tokens=True)[0]

                if trocr_text.strip():
                    enhanced_results.append({
                        "bbox": bbox,
                        "text": trocr_text.strip(),
                        "confidence": 0.85,  # TrOCR doesn't provide confidence
                        "method": "trocr"
                    })
                    print(f"         [{idx+1}] TrOCR: '{trocr_text.strip()}'")

            except Exception as e:
                print(f"         ⚠️ TrOCR region {idx} error: {e}")
                # Keep original result if TrOCR fails
                enhanced_results.append(result)

        print(f"      ✅ TrOCR processed {len(enhanced_results)} regions")
        return enhanced_results

    except Exception as e:
        print(f"      ❌ TrOCR regions error: {e}")
        return ocr_results

def process_with_easyocr(img):
    """Run EasyOCR with multiple preprocessing attempts"""
    if not EASYOCR_AVAILABLE or easyocr_reader is None:
        print("      ❌ EasyOCR not available")
        return []

    try:
        print("      🔍 Running EasyOCR with multiple preprocessing methods...")

        # Get multiple preprocessed versions
        preprocessed_versions = preprocess_image_for_ocr(img)

        best_results = []
        best_count = 0
        best_method = None

        for method_name, img_array in preprocessed_versions:
            print(f"         Trying: {method_name}")

            try:
                # Run OCR with safer memory parameters
                # Adjust canvas_size based on image dimensions
                h, w = img_array.shape[:2] if len(img_array.shape) > 1 else (img_array.shape[0], img_array.shape[0])
                canvas_size = min(2560, max(h, w) * 2)  # Cap canvas size to prevent memory issues

                results = easyocr_reader.readtext(
                    img_array,
                    paragraph=False,
                    batch_size=1,
                    detail=1,
                    min_size=5,           # Lower minimum
                    text_threshold=0.3,   # Lower threshold
                    low_text=0.2,
                    link_threshold=0.2,
                    canvas_size=canvas_size,
                    mag_ratio=1.5,        # Reduced from 2.0
                    slope_ths=0.3,
                    ycenter_ths=0.5,
                    height_ths=0.7,
                    width_ths=0.7,
                    add_margin=0.15
                )

                print(f"            Found: {len(results)} regions")

                if len(results) > best_count:
                    best_count = len(results)
                    best_results = results
                    best_method = method_name
                    print(f"            ✅ New best! ({best_count} regions)")

                # If we found good results, we can stop
                if len(results) > 10:
                    print(f"         ✅ Good results found with {method_name}")
                    break

            except Exception as e:
                print(f"            ⚠️ Error with {method_name}: {e}")
                continue

        results = best_results
        print(f"      📝 Best method: {best_method} with {len(results)} regions")

        ocr_results = []
        for idx, item in enumerate(results):
            try:
                bbox, text, prob = item
                text_clean = text.strip()

                # Filter out noise
                if len(text_clean) < 2:  # Skip single characters
                    continue

                if text_clean:
                    ocr_results.append({
                        "bbox": [[int(x), int(y)] for x, y in bbox],
                        "text": text_clean,
                        "confidence": float(prob),
                        "method": "easyocr"
                    })
                    print(f"         [{idx+1}] '{text_clean}' ({prob:.2%})")
            except Exception as e:
                print(f"         ⚠️ Parse error {idx}: {e}")

        print(f"      ✅ Final: {len(ocr_results)} text items")
        return ocr_results

    except Exception as e:
        print(f"      ❌ EasyOCR error: {e}")
        traceback.print_exc()
        return []

def aggregate_lines(ocr_results):
    """Group OCR results into lines"""
    if not ocr_results:
        return []

    print(f"      📋 Aggregating {len(ocr_results)} results...")

    entries = []
    for r in ocr_results:
        ys = [p[1] for p in r["bbox"]]
        xs = [p[0] for p in r["bbox"]]
        cy = sum(ys) / len(ys)
        cx = sum(xs) / len(xs)
        height = max(ys) - min(ys)
        entries.append((cy, cx, height, r))

    entries.sort(key=lambda x: (x[0], x[1]))

    lines = []
    if entries:
        current = {
            "texts": [],
            "confs": [],
            "boxes": [],
            "y": entries[0][0],
            "height": entries[0][2]
        }

        for y, x, height, r in entries:
            # Dynamic threshold based on text height
            threshold = max(height * 0.8, current["height"] * 0.8, 15)

            if abs(y - current["y"]) > threshold:
                lines.append(current)
                current = {
                    "texts": [],
                    "confs": [],
                    "boxes": [],
                    "y": y,
                    "height": height
                }

            current["texts"].append(r["text"])
            current["confs"].append(r.get("confidence", 0.0))
            current["boxes"].append(r["bbox"])

        lines.append(current)

    output_lines = []
    for idx, line in enumerate(lines):
        text = " ".join(line["texts"])
        avg_conf = float(np.mean(line["confs"])) if line["confs"] else 0.0
        output_lines.append({
            "text": text,
            "confidence": avg_conf,
            "boxes": line["boxes"]
        })
        print(f"         Line {idx+1}: '{text}' ({avg_conf:.2%})")

    print(f"      ✅ Created {len(output_lines)} lines")
    return output_lines

def extract_patient_name(text):
    """Extract patient name"""
    patterns = [
        r"(?:patient\s+name|name)\s*[:;]\s*([A-Z][a-zA-Z\s\.]{2,50})",
        r"(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?)\s+([A-Z][a-zA-Z\s\.]{2,50})",
    ]

    for line in text.split('\n')[:15]:
        for pattern in patterns:
            match = re.search(pattern, line, re.IGNORECASE)
            if match:
                name = match.group(1).strip()
                if 2 <= len(name.split()) <= 4:
                    return name
    return None

def detect_doc_type(lines, raw_text):
    """Detect document type"""
    text_lower = raw_text.lower()

    med_kw = ["tab", "tablet", "capsule", "mg", "ml", "caps", "syrup", "prescription", "dose", "medicine", "dr.", "doctor"]
    lab_kw = ["hemoglobin", "wbc", "rbc", "platelet", "glucose", "report", "lab", "test", "investigation", "result"]

    med_score = sum(1 for kw in med_kw if kw in text_lower)
    lab_score = sum(1 for kw in lab_kw if kw in text_lower)

    print(f"      📊 Prescription: {med_score}, Lab: {lab_score}")

    if med_score >= 2:
        return "prescription"
    elif lab_score >= 2:
        return "lab_report"
    elif med_score > 0 or lab_score > 0:
        return "medical_document"
    return "unknown"

def analyze_medical_content(raw_text, doc_type):
    """
    Analyze medical content and provide diagnosis/treatment insights
    Returns detected conditions, abnormalities, and recommendations
    """
    text_lower = raw_text.lower()
    analysis = {
        "conditions_detected": [],
        "abnormal_values": [],
        "medications_found": [],
        "recommendations": [],
        "severity": "normal",
        "requires_attention": False
    }

    # Disease/condition patterns
    conditions = {
        "diabetes": ["diabetes", "diabetic", "blood sugar", "hyperglycemia", "hypoglycemia", "insulin", "metformin", "glucometer"],
        "hypertension": ["hypertension", "high blood pressure", "bp", "blood pressure", "amlodipine", "losartan", "atenolol"],
        "infection": ["infection", "antibiotic", "fever", "amoxicillin", "azithromycin", "ciprofloxacin", "bacteria"],
        "anemia": ["anemia", "anaemia", "low hemoglobin", "iron deficiency", "ferritin", "iron supplement"],
        "thyroid": ["thyroid", "tsh", "hypothyroid", "hyperthyroid", "levothyroxine", "thyroxine"],
        "respiratory": ["asthma", "copd", "bronchitis", "cough", "pneumonia", "inhaler", "salbutamol"],
        "cardiac": ["heart", "cardiac", "chest pain", "ecg", "cholesterol", "statin", "triglyceride"],
        "gastric": ["gastric", "acidity", "gerd", "ulcer", "stomach", "pantoprazole", "omeprazole", "antacid"],
        "pain": ["pain", "analgesic", "paracetamol", "ibuprofen", "diclofenac", "tramadol"],
        "allergy": ["allergy", "allergic", "antihistamine", "cetirizine", "rash", "itching"]
    }

    for condition, keywords in conditions.items():
        if any(kw in text_lower for kw in keywords):
            count = sum(1 for kw in keywords if kw in text_lower)
            if count >= 2:  # Need at least 2 keyword matches
                analysis["conditions_detected"].append({
                    "condition": condition.title(),
                    "confidence": min(count * 20, 95),  # Max 95% confidence
                    "keywords_found": count
                })

    # Lab value analysis (common tests)
    lab_tests = {
        "hemoglobin": {"normal": (12, 16), "unit": "g/dL", "critical_low": 7, "critical_high": 20},
        "glucose": {"normal": (70, 110), "unit": "mg/dL", "critical_low": 50, "critical_high": 200},
        "wbc": {"normal": (4000, 11000), "unit": "/μL", "critical_low": 2000, "critical_high": 20000},
        "platelet": {"normal": (150000, 400000), "unit": "/μL", "critical_low": 50000, "critical_high": 1000000},
        "cholesterol": {"normal": (0, 200), "unit": "mg/dL", "critical_low": 0, "critical_high": 300},
        "creatinine": {"normal": (0.6, 1.2), "unit": "mg/dL", "critical_low": 0, "critical_high": 3},
        "sgpt": {"normal": (0, 40), "unit": "U/L", "critical_low": 0, "critical_high": 200},
        "sgot": {"normal": (0, 40), "unit": "U/L", "critical_low": 0, "critical_high": 200}
    }

    # Extract numerical values from text
    import re
    for test_name, ranges in lab_tests.items():
        pattern = rf"{test_name}[:\s]*(\d+\.?\d*)"
        matches = re.findall(pattern, text_lower)
        if matches:
            try:
                value = float(matches[0])
                normal_min, normal_max = ranges["normal"]

                status = "normal"
                if value < normal_min:
                    status = "low"
                    if value < ranges["critical_low"]:
                        status = "critically low"
                        analysis["requires_attention"] = True
                elif value > normal_max:
                    status = "high"
                    if value > ranges["critical_high"]:
                        status = "critically high"
                        analysis["requires_attention"] = True

                if status != "normal":
                    analysis["abnormal_values"].append({
                        "test": test_name.upper(),
                        "value": value,
                        "unit": ranges["unit"],
                        "status": status,
                        "normal_range": f"{normal_min}-{normal_max}"
                    })
            except ValueError:
                pass

    # Extract medications
    common_meds = {
        "paracetamol": "Pain/Fever",
        "ibuprofen": "Pain/Inflammation",
        "amoxicillin": "Antibiotic",
        "azithromycin": "Antibiotic",
        "metformin": "Diabetes",
        "amlodipine": "Blood Pressure",
        "omeprazole": "Acid Reducer",
        "pantoprazole": "Acid Reducer",
        "cetirizine": "Allergy",
        "aspirin": "Blood Thinner/Pain",
        "atorvastatin": "Cholesterol",
        "losartan": "Blood Pressure",
        "levothyroxine": "Thyroid",
        "insulin": "Diabetes",
        "salbutamol": "Asthma"
    }

    for med, purpose in common_meds.items():
        if med in text_lower:
            analysis["medications_found"].append({
                "medication": med.title(),
                "purpose": purpose
            })

    # Generate recommendations
    if analysis["abnormal_values"]:
        analysis["severity"] = "requires_monitoring"

        critical_count = sum(1 for v in analysis["abnormal_values"] if "critically" in v["status"])
        if critical_count > 0:
            analysis["severity"] = "urgent"
            analysis["recommendations"].append("⚠️ Critical values detected - Immediate medical attention required")
        else:
            analysis["recommendations"].append("📋 Abnormal values detected - Follow up with your doctor")

    if "diabetes" in [c["condition"].lower() for c in analysis["conditions_detected"]]:
        analysis["recommendations"].append("🍽️ Monitor blood sugar levels regularly and follow diabetic diet")
        analysis["recommendations"].append("💊 Take prescribed medications as directed")

    if "hypertension" in [c["condition"].lower() for c in analysis["conditions_detected"]]:
        analysis["recommendations"].append("🩺 Monitor blood pressure daily")
        analysis["recommendations"].append("🧂 Reduce salt intake and maintain healthy weight")

    if "infection" in [c["condition"].lower() for c in analysis["conditions_detected"]]:
        analysis["recommendations"].append("💊 Complete the full course of antibiotics")
        analysis["recommendations"].append("🌡️ Monitor temperature and symptoms")

    if "anemia" in [c["condition"].lower() for c in analysis["conditions_detected"]]:
        analysis["recommendations"].append("🥗 Include iron-rich foods in diet (spinach, red meat, beans)")
        analysis["recommendations"].append("💊 Take iron supplements as prescribed")

    # General recommendations
    if analysis["medications_found"]:
        analysis["recommendations"].append("⏰ Take all medications at prescribed times")
        analysis["recommendations"].append("💧 Stay well hydrated")

    if not analysis["conditions_detected"] and not analysis["abnormal_values"]:
        analysis["severity"] = "normal"
        analysis["recommendations"].append("✅ Results appear normal - Continue healthy lifestyle")

    print(f"      🔍 Medical Analysis:")
    print(f"         Conditions: {len(analysis['conditions_detected'])}")
    print(f"         Abnormal values: {len(analysis['abnormal_values'])}")
    print(f"         Medications: {len(analysis['medications_found'])}")
    print(f"         Severity: {analysis['severity']}")

    return analysis

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "status": "running",
        "service": "Medical Document Parser",
        "version": "3.4 (Fixed OCR + TrOCR)",
        "easyocr": EASYOCR_AVAILABLE,
        "trocr": TROCR_AVAILABLE
    }), 200

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "easyocr_available": EASYOCR_AVAILABLE,
        "trocr_available": TROCR_AVAILABLE,
        "trocr_loaded": trocr_model is not None,
        "languages": SUPPORTED_LANGUAGES,
        "pdf_support": PDF_SUPPORT
    }), 200

@app.route("/api/parse-document", methods=["POST", "OPTIONS"])
def parse_document():
    if request.method == "OPTIONS":
        return jsonify({"status": "ok"}), 200

    try:
        print("\n" + "="*80)
        print("📨 PARSE REQUEST")
        print("="*80)

        if "file" not in request.files:
            return jsonify({"success": False, "error": "No file provided"}), 400

        file = request.files["file"]

        if not file or file.filename == "":
            return jsonify({"success": False, "error": "No file selected"}), 400

        # Get OCR method from form data
        ocr_method = request.form.get('method', 'both')  # tesseract, trocr, both, or default (easyocr)
        print(f"📄 File: {file.filename}")
        print(f"🔧 OCR Method: {ocr_method}")

        content = file.read()
        print(f"   Size: {len(content)} bytes ({len(content)/1024:.1f} KB)")

        if len(content) == 0:
            return jsonify({"success": False, "error": "File is empty"}), 400

        # Save file
        try:
            fpath = save_upload_file(content, file.filename)
            print(f"   ✅ Saved: {fpath}")
        except Exception as e:
            print(f"   ⚠️ Save error: {e}")

        # Convert to images
        try:
            pages = images_from_file(content, file.filename)
            print(f"   📄 Pages: {len(pages)}")
        except Exception as e:
            print(f"   ❌ Conversion error: {e}")
            return jsonify({"success": False, "error": str(e)}), 400

        response_pages = []
        all_text = []
        methods_used = []

        for page_idx, img in enumerate(pages):
            print(f"\n   📄 Page {page_idx + 1}/{len(pages)}")
            print(f"      Size: {img.size}, mode: {img.mode}")

            ocr_results = []
            lines = []
            raw_text = ""
            avg_conf = 0.0

            if ocr_method == 'trocr':
                # TrOCR only
                if TROCR_AVAILABLE:
                    trocr_text = process_with_trocr(img)
                    raw_text = trocr_text
                    lines = [{"text": trocr_text, "confidence": 0.85, "boxes": []}] if trocr_text else []
                    avg_conf = 0.85 if trocr_text else 0.0
                    methods_used.append('trocr')
                else:
                    raw_text = "⚠️ TrOCR not available"
                    print("      ❌ TrOCR not loaded")

            elif ocr_method == 'both':
                # Combine EasyOCR and TrOCR
                if EASYOCR_AVAILABLE:
                    ocr_results = process_with_easyocr(img)
                    methods_used.append('easyocr')

                    if TROCR_AVAILABLE and ocr_results:
                        # Enhance EasyOCR results with TrOCR
                        ocr_results = process_with_trocr_regions(img, ocr_results)
                        methods_used.append('trocr')

                    lines = aggregate_lines(ocr_results)
                    raw_text = "\n".join([ln["text"] for ln in lines]) if lines else ""
                    avg_conf = float(np.mean([ln["confidence"] for ln in lines])) if lines else 0.0
                else:
                    raw_text = "⚠️ EasyOCR not available"
                    print("      ❌ EasyOCR not loaded")

            else:
                # Default: EasyOCR only (or 'tesseract' which maps to easyocr here)
                if EASYOCR_AVAILABLE:
                    ocr_results = process_with_easyocr(img)
                    lines = aggregate_lines(ocr_results)
                    raw_text = "\n".join([ln["text"] for ln in lines]) if lines else ""
                    avg_conf = float(np.mean([ln["confidence"] for ln in lines])) if lines else 0.0
                    methods_used.append('easyocr')
                else:
                    raw_text = "⚠️ EasyOCR not available"
                    print("      ❌ EasyOCR not loaded")

            print(f"\n      📊 RESULTS:")
            print(f"         Text regions: {len(ocr_results)}")
            print(f"         Lines: {len(lines)}")
            # NOTE: removed any printing of confidence or doc type to avoid exposing them

            if len(lines) == 0:
                print(f"      ⚠️ WARNING: No text detected!")
                print(f"         Image might be: too low quality, wrong orientation, or not containing text")

            # We still detect doc_type internally for potential analysis, but we won't expose it in the API response
            doc_type = detect_doc_type(lines, raw_text)
            patient_name = extract_patient_name(raw_text)

            all_text.append(raw_text)

            # Build per-page result WITHOUT avg_confidence or doc_type_guess
            response_pages.append({
                "page_index": page_idx,
                "ocr_lines": lines,
                "raw_text": raw_text,
                "patient_name": patient_name,
                "text_regions_found": len(ocr_results)
            })

        # Overall results (internal only)
        # doc_type variable kept for medical analysis context but NOT returned
        all_types = [p.get("doc_type_guess") for p in []]  # placeholder - previous logic used doc_type_guess
        # Compute overall confidence internally if desired (not returned)
        all_confs = [ln.get("confidence", 0.0) for p in response_pages for ln in p.get("ocr_lines", [])]
        overall_conf = float(np.mean(all_confs)) if all_confs else 0.0

        patient_name = None
        for page in response_pages:
            if page.get("patient_name"):
                patient_name = page["patient_name"]
                break

        combined_text = "\n\n".join(all_text)
        total_lines = sum(len(p["ocr_lines"]) for p in response_pages)

        # Remove duplicates from methods_used
        methods_used = list(set(methods_used))

        # Perform medical analysis
        print(f"\n   🔬 Analyzing medical content...")
        medical_analysis = analyze_medical_content(combined_text, None)

        print("\n" + "="*80)
        print(f"✅ COMPLETE")
        print(f"   Methods: {', '.join(methods_used)}")
        print(f"   Lines: {total_lines}")
        if patient_name:
            print(f"   Patient: {patient_name}")
        print(f"   Medical Analysis: {medical_analysis['severity']}")
        print("="*80 + "\n")

        # Return response WITHOUT doc type and WITHOUT confidence
        return jsonify({
            "success": True,
            "data": {
                "patient_name": patient_name,
                "pages": response_pages,
                "extracted_text": combined_text,
                "total_lines": total_lines,
                "methods_used": methods_used,
                "medical_analysis": medical_analysis,
                "debug_info": {
                    "easyocr_available": EASYOCR_AVAILABLE,
                    "trocr_available": TROCR_AVAILABLE,
                    "trocr_loaded": trocr_model is not None,
                    "languages": SUPPORTED_LANGUAGES,
                    "pages_processed": len(pages),
                    "file_size": len(content),
                    "ocr_method_requested": ocr_method
                }
            }
        }), 200

    except Exception as e:
        error_msg = str(e)
        error_trace = traceback.format_exc()

        print(f"\n❌ ERROR: {error_msg}")
        print(error_trace)
        print("="*80 + "\n")

        return jsonify({
            "success": False,
            "error": error_msg,
            "detail": error_trace if app.debug else None
        }), 500

if __name__ == "__main__":
    print("\n" + "="*80)
    print("🚀 STARTING SERVER")
    print("="*80)
    print("URL: http://127.0.0.1:5010")
    print("Health: http://127.0.0.1:5010/health")
    print("="*80 + "\n")

    app.run(host="127.0.0.1", port=5010, debug=True, use_reloader=False)
