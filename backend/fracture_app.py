from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from PIL import Image
import os
import json

app = Flask(__name__)
CORS(app)

try:
    import tensorflow as tf
    TF_AVAILABLE = True
    print("✅ TensorFlow available")
except:
    TF_AVAILABLE = False
    print("⚠️ TensorFlow not available")

model = None
model_path = 'models/fracture_model.h5'
class_indices_path = 'models/class_indices.json'
CLASSES = {}

# Load model
if TF_AVAILABLE and os.path.exists(model_path):
    try:
        model = tf.keras.models.load_model(model_path)
        print(f"✅ Model loaded from: {model_path}")
        
        # Load class indices
        if os.path.exists(class_indices_path):
            with open(class_indices_path, 'r') as f:
                class_indices = json.load(f)
            # Reverse mapping: index -> class_name
            CLASSES = {v: k for k, v in class_indices.items()}
            print(f"✅ Class indices loaded: {CLASSES}")
        else:
            print("⚠️ class_indices.json not found, using defaults")
            CLASSES = {0: 'Fracture', 1: 'Normal'}
            
    except Exception as e:
        print(f"❌ Failed to load model: {e}")
        CLASSES = {0: 'Fracture', 1: 'Normal'}
else:
    print(f"⚠️ Model not loaded (TF: {TF_AVAILABLE}, Path exists: {os.path.exists(model_path)})")
    CLASSES = {0: 'Fracture', 1: 'Normal'}

@app.route('/', methods=['GET'])
def home():
    return {
        "service": "Fracture Detection API",
        "status": "running",
        "model_loaded": model is not None,
        "tensorflow_available": TF_AVAILABLE,
        "classes": CLASSES
    }

@app.route('/health', methods=['GET'])
def health():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "tensorflow": TF_AVAILABLE
    }

@app.route('/api/analyze', methods=['POST'])
def analyze():
    try:
        if model is None:
            return jsonify({
                "success": False,
                "error": "Model not loaded. Please ensure TensorFlow is installed and model file exists."
            }), 503
        
        if 'image' not in request.files:
            return jsonify({"success": False, "error": "No image provided"}), 400
        
        file = request.files['image']
        if not file or file.filename == '':
            return jsonify({"success": False, "error": "Empty file"}), 400
            
        print(f"\n📥 Analyzing: {file.filename}")
        
        # Process image
        img = Image.open(file.stream).convert('RGB')
        original_size = img.size
        img = img.resize((224, 224))
        
        # Normalize to [0, 1]
        img_array = np.array(img, dtype='float32') / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        
        print(f"   Image shape: {img_array.shape}")
        print(f"   Value range: [{img_array.min():.3f}, {img_array.max():.3f}]")
        
        # Get predictions
        raw_predictions = model.predict(img_array, verbose=0)[0]
        print(f"   Raw predictions shape: {raw_predictions.shape}")
        print(f"   Raw predictions: {raw_predictions}")
        
        # Handle different output formats
        if len(raw_predictions) == 1:
            # Binary classification with sigmoid (single output)
            # Output is probability of positive class
            prob = float(raw_predictions[0])
            predictions_dict = {
                CLASSES.get(1, 'Normal'): prob,
                CLASSES.get(0, 'Fracture'): 1 - prob
            }
            predicted_idx = 1 if prob > 0.5 else 0
            
        elif len(raw_predictions) == 2:
            # Binary classification with softmax (two outputs)
            # Apply softmax if values aren't already probabilities
            if raw_predictions.max() > 1.0 or raw_predictions.min() < 0:
                # Values are logits, apply softmax
                exp_preds = np.exp(raw_predictions - np.max(raw_predictions))
                probabilities = exp_preds / exp_preds.sum()
            else:
                # Already probabilities
                probabilities = raw_predictions
            
            # Map to class names
            predictions_dict = {}
            for idx, prob in enumerate(probabilities):
                class_name = CLASSES.get(idx, f'Class_{idx}')
                predictions_dict[class_name] = float(prob)
            
            predicted_idx = int(np.argmax(probabilities))
            
        else:
            # Multi-class (shouldn't happen for binary, but handle it)
            probabilities = raw_predictions / raw_predictions.sum()
            predictions_dict = {}
            for idx, prob in enumerate(probabilities):
                class_name = CLASSES.get(idx, f'Class_{idx}')
                predictions_dict[class_name] = float(prob)
            
            predicted_idx = int(np.argmax(probabilities))
        
        print(f"   Processed predictions: {predictions_dict}")
        
        # Get predicted class
        predicted_class = CLASSES.get(predicted_idx, 'Unknown')
        confidence = predictions_dict.get(predicted_class, 0.0)
        
        # Determine if fracture
        is_fracture = predicted_class.lower() == 'fracture'
        
        # Confidence level
        if confidence >= 0.85:
            confidence_level = "HIGH"
        elif confidence >= 0.65:
            confidence_level = "MODERATE"
        else:
            confidence_level = "UNCERTAIN"
        
        # Generate recommendation
        if is_fracture:
            if confidence >= 0.85:
                recommendation = "⚠️ HIGH CONFIDENCE: Fracture detected. Immediate medical attention strongly recommended. Consult an orthopedic specialist."
            elif confidence >= 0.65:
                recommendation = "⚠️ MODERATE CONFIDENCE: Possible fracture detected. Medical evaluation recommended to confirm diagnosis."
            else:
                recommendation = "⚠️ LOW CONFIDENCE: Fracture possibility detected but uncertain. Consider professional medical imaging for accurate diagnosis."
        else:
            if confidence >= 0.85:
                recommendation = "✅ HIGH CONFIDENCE: No fracture detected. Bone structure appears normal. Monitor for any developing symptoms."
            elif confidence >= 0.65:
                recommendation = "✅ MODERATE CONFIDENCE: No significant fracture detected. If pain persists or worsens, consult a healthcare provider."
            else:
                recommendation = "⚠️ UNCERTAIN: Analysis inconclusive. Professional medical evaluation recommended for definitive diagnosis."
        
        # Build response
        result = {
            "success": True,
            "prediction": predicted_class,
            "condition": predicted_class,
            "is_fracture": is_fracture,
            "confidence": confidence * 100,  # Convert to percentage
            "confidence_level": confidence_level,
            "predictions": {k: v * 100 for k, v in predictions_dict.items()},  # Convert to percentages
            "detailed_probabilities": predictions_dict,  # Keep original 0-1 scale
            "recommendation": recommendation,
            "metadata": {
                "image_size": f"{original_size[0]}x{original_size[1]}",
                "processed_size": "224x224",
                "model_output_size": len(raw_predictions)
            }
        }
        
        print(f"✅ Result: {predicted_class} ({confidence*100:.1f}% confidence)")
        print(f"   Detailed: {predictions_dict}\n")
        
        return jsonify(result), 200
        
    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print("❌ ERROR:")
        print(error_trace)
        
        return jsonify({
            "success": False,
            "error": "Analysis failed",
            "detail": str(e),
            "trace": error_trace if app.debug else None
        }), 500

if __name__ == '__main__':
    print("=" * 70)
    print("🦴 FRACTURE DETECTION SERVICE")
    print("=" * 70)
    print(f"Model Status: {'✅ Loaded' if model else '❌ Not Loaded'}")
    print(f"TensorFlow: {'✅ Available' if TF_AVAILABLE else '❌ Not Available'}")
    print(f"Classes: {CLASSES}")
    print(f"Model Path: {model_path}")
    print(f"Server: http://localhost:5001")
    print("=" * 70)
    print()
    
    app.run(host='0.0.0.0', port=5001, debug=True)