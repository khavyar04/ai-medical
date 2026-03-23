# cnn_service.py
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import base64
from io import BytesIO
from PIL import Image
import numpy as np

# Optional: import tensorflow if you have a trained model
try:
    import tensorflow as tf
    TF_AVAILABLE = True
except Exception:
    TF_AVAILABLE = False

app = Flask(__name__)
CORS(app)  # allow requests from your front-end during development

MODEL_PATH = os.path.join("models", "best_model.h5")
MODEL = None

# Example classes - change to match your model
CLASSES = ["Normal", "Pneumonia", "Tuberculosis", "COVID-19", "Other_Abnormality"]

def load_model():
    global MODEL
    if TF_AVAILABLE and os.path.exists(MODEL_PATH):
        try:
            MODEL = tf.keras.models.load_model(MODEL_PATH)
            app.logger.info("✅ Model loaded from %s", MODEL_PATH)
        except Exception as e:
            app.logger.error("⚠️ Failed to load model: %s", e)
            MODEL = None
    else:
        MODEL = None
        if not TF_AVAILABLE:
            app.logger.warning("⚠️ TensorFlow not available - using mock predictions")
        else:
            app.logger.warning("⚠️ Model file not found - using mock predictions")

def preprocess_image(pil_img, target_size=(224, 224)):
    # convert to RGB, resize, normalize - adapt to how your model expects input
    if pil_img.mode != "RGB":
        pil_img = pil_img.convert("RGB")
    pil_img = pil_img.resize(target_size)
    arr = np.array(pil_img).astype("float32") / 255.0
    # shape: (1, H, W, C)
    return np.expand_dims(arr, axis=0)

def mock_predict():
    # deterministic mock (returns highest probability for index 0)
    probs = np.zeros(len(CLASSES), dtype=float)
    probs[0] = 0.9
    probs[1:] = (1.0 - probs[0]) / (len(CLASSES) - 1)
    return probs.tolist()

@app.route("/", methods=["GET"])
def index():
    return """
    <h1>Medical Image Service</h1>
    <p>Endpoints:</p>
    <ul>
      <li>GET /health — check server</li>
      <li>POST /api/analyze — upload image as form field 'file' or JSON &lt;image_base64&gt;</li>
    </ul>
    """, 200

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model_loaded": bool(MODEL)}), 200

@app.route("/api/analyze", methods=["POST"])
def analyze():
    try:
        # 1) Try to read multipart file upload first
        if "file" in request.files:
            file = request.files["file"]
            img = Image.open(file.stream)
            app.logger.info("Received file upload: %s", file.filename)

        else:
            # 2) fallback to image_base64 in JSON body
            data = request.get_json(silent=True) or {}
            image_b64 = data.get("image_base64") or data.get("image")
            if not image_b64:
                return jsonify({"error": "No file uploaded and no image_base64 in JSON"}), 400

            # allow "data:image/png;base64,..." style strings
            if "," in image_b64:
                image_b64 = image_b64.split(",", 1)[1]
            image_bytes = base64.b64decode(image_b64)
            img = Image.open(BytesIO(image_bytes))
            app.logger.info("Received base64 image")

        # 3) preprocess and predict
        x = preprocess_image(img, target_size=(224, 224))

        if MODEL is not None:
            # actual model prediction
            if TF_AVAILABLE:
                preds = MODEL.predict(x)
                # ensure it's a flat vector
                if preds.ndim > 1 and preds.shape[0] == 1:
                    preds = preds[0]
                probs = preds.tolist()
            else:
                app.logger.error("TensorFlow missing but MODEL is not None - fallback to mock")
                probs = mock_predict()
        else:
            # mock prediction when no model found
            probs = mock_predict()

        # build response
        best_idx = int(np.argmax(probs))
        result = {
            "prediction": CLASSES[best_idx],
            "probabilities": {CLASSES[i]: float(probs[i]) for i in range(len(CLASSES))},
            "model_loaded": bool(MODEL),
            "notes": "This is a mock prediction" if MODEL is None else "Real model prediction",
        }
        return jsonify(result), 200

    except Exception as e:
        app.logger.exception("Failed to analyze image")
        return jsonify({"error": "internal_server_error", "detail": str(e)}), 500

if __name__ == "__main__":
    load_model()
    # listen on 0.0.0.0 to accept requests from other machines (or Next.js dev server)
    app.run(host="0.0.0.0", port=5000, debug=True)
