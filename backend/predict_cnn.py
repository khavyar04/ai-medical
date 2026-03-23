# predict_cnn.py
import tensorflow as tf
import numpy as np
from PIL import Image
import matplotlib.pyplot as plt
import os
import sys

MODEL_PATH = 'models/fracture_effnetb0_best.h5'
CLASSES = ['Normal', 'Fracture']
HIGH_CONF = 0.80
MEDIUM_CONF = 0.60

def load_model():
    if not os.path.exists(MODEL_PATH):
        print(f"❌ Model not found: {MODEL_PATH}")
        return None
    try:
        print("📦 Loading model...")
        model = tf.keras.models.load_model(MODEL_PATH, compile=False)
        print("✅ Model loaded.")
        return model
    except Exception as e:
        print(f"❌ Error loading model: {e}")
        return None

def preprocess_image(image_path):
    from tensorflow.keras.applications.efficientnet import preprocess_input
    img = Image.open(image_path).convert('RGB')
    img_resized = img.resize((224, 224))
    arr = np.array(img_resized).astype('float32')
    arr = preprocess_input(arr)
    img_tensor = np.expand_dims(arr, axis=0)
    return img, img_tensor

def postprocess_preds(preds):
    preds = np.array(preds)
    if preds.ndim == 2 and preds.shape[1] == 2:
        probs = preds[0]
        idx = int(np.argmax(probs))
        return idx, float(probs[idx]), probs
    elif preds.ndim == 1 or (preds.ndim == 2 and preds.shape[1] == 1):
        p = float(preds[0]) if preds.ndim == 1 else float(preds[0][0])
        probs = np.array([1.0 - p, p])
        idx = 1 if p >= 0.5 else 0
        return idx, float(probs[idx]), probs
    else:
        probs = preds[0]
        idx = int(np.argmax(probs))
        return idx, float(probs[idx]), probs

def interpret_prediction(predictions, predicted_idx, confidence):
    is_fracture = predicted_idx == 1
    if confidence >= HIGH_CONF:
        level = "HIGH"
    elif confidence >= MEDIUM_CONF:
        level = "MEDIUM"
    else:
        level = "LOW (UNCERTAIN)"
    return level

def predict_single(model, image_path, show_plot=True):
    print("\n" + "="*60)
    print(f"Analyzing: {image_path}")
    print("="*60)
    img, img_tensor = preprocess_image(image_path)
    preds = model.predict(img_tensor, verbose=0)
    idx, confidence, probs = postprocess_preds(preds)
    print(f"\nPredictions:\n  Normal:   {probs[0]:.4f}\n  Fracture: {probs[1]:.4f}")
    print(f"\nPredicted: {CLASSES[idx]} ({confidence*100:.2f}%)")
    level = interpret_prediction(probs, idx, confidence)
    print(f"Confidence level: {level}")

    # Recommendation
    if level == "LOW (UNCERTAIN)":
        print("⚠️  Low confidence — manual review required.")
    elif idx == 1:
        if level == "HIGH":
            print("🚨 High confidence fracture — immediate attention recommended.")
        else:
            print("⚠️  Possible fracture — consult clinician.")
    else:
        if level == "HIGH":
            print("✓ No fracture detected with high confidence.")
        else:
            print("ℹ️  Likely no fracture, monitor symptoms.")

    # Visualize
    if show_plot:
        fig, axes = plt.subplots(1,2,figsize=(12,5))
        axes[0].imshow(img)
        axes[0].axis('off')
        axes[0].set_title(os.path.basename(image_path))
        bars = axes[1].bar(CLASSES, probs, color=['#10B981','#EF4444'], alpha=0.8, edgecolor='black')
        axes[1].set_ylim([0,1])
        axes[1].set_ylabel('Probability')
        axes[1].set_title(f"{CLASSES[idx]} ({confidence*100:.1f}%) - {level}")
        for bar, p in zip(bars, probs):
            axes[1].text(bar.get_x()+bar.get_width()/2., p, f'{p*100:.1f}%', ha='center', va='bottom', fontweight='bold')
        plt.tight_layout()
        plt.show()

def predict_batch(model, folder):
    if not os.path.exists(folder):
        print(f"❌ Folder not found: {folder}")
        return
    image_files = [f for f in os.listdir(folder) if f.lower().endswith(('.jpg','.jpeg','.png'))]
    if not image_files:
        print("❌ No images found.")
        return
    results = []
    for f in image_files:
        p = os.path.join(folder, f)
        try:
            img, img_tensor = preprocess_image(p)
            preds = model.predict(img_tensor, verbose=0)
            idx, confidence, probs = postprocess_preds(preds)
            level = interpret_prediction(probs, idx, confidence)
            results.append({'file': f, 'pred': CLASSES[idx], 'conf': confidence, 'level': level})
            emoji = "🔴" if idx == 1 else "🟢"
            print(f"{emoji} {f:30s} -> {CLASSES[idx]:10s} ({confidence*100:5.1f}%) [{level}]")
        except Exception as e:
            print(f"❌ {f} -> Error: {e}")
    return results

def interactive_mode(model):
    while True:
        print("\n1) Predict single\n2) Predict folder\n3) Exit")
        c = input("Choice: ").strip()
        if c == '1':
            p = input("Image path: ").strip()
            if os.path.exists(p): predict_single(model, p, show_plot=True)
            else: print("Not found.")
        elif c == '2':
            p = input("Folder path: ").strip()
            predict_batch(model, p)
        elif c == '3':
            break
        else:
            print("Invalid")

def main():
    model = load_model()
    if model is None: return
    if len(sys.argv) > 1:
        path = sys.argv[1]
        if os.path.isfile(path):
            predict_single(model, path)
        elif os.path.isdir(path):
            predict_batch(model, path)
        else:
            print("Path not found")
    else:
        interactive_mode(model)

if __name__ == '__main__':
    main()
