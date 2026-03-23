# usage.py
import os
import sys
from PIL import Image
import numpy as np
import traceback

# TensorFlow / Keras import (ensure this is present)
import tensorflow as tf
from tensorflow import keras

# Import our gradcam utilities (the file you replaced)
from gradcam_utils import (
    get_gradcam_heatmap,
    display_heatmap_terminal_blocks,
    generate_gradcam_base64,
    save_gradcam_image,
)

# --------- Configuration ---------
# Point this to your actual model file
MODEL_PATH = "models/fracture_model.h5"  # <-- change if needed

# Candidate image paths (will use the first that exists)
CANDIDATE_IMAGES = [
    "C:/Users/khavy/Downloads/download (6).jpeg",
    "test_xray.jpg",
    "test.jpg",
]

# Output path for saved gradcam image
OUT_PATH = "gradcam_output.png"

# --------- Helper functions ---------
def ensure_model_built(model, input_shape=(1, 224, 224, 3)):
    """
    Ensure model.input / model.output exist by making a dummy forward pass if needed.
    """
    try:
        # Accessing model.inputs sometimes raises if not built
        _ = model.inputs
        return True
    except Exception:
        try:
            dummy = np.zeros(input_shape, dtype=np.float32)
            _ = model.predict(dummy, verbose=0)
            print("✅ Model built by performing a dummy prediction.")
            return True
        except Exception as e:
            try:
                model.build(input_shape)
                print("✅ Model built via model.build().")
                return True
            except Exception as e2:
                print("❌ Failed to build model automatically:", e, e2)
                return False

def find_image_path():
    for p in CANDIDATE_IMAGES:
        if os.path.exists(p):
            return p
    return None

def load_and_preprocess_image(path, target_size=(224,224)):
    img = Image.open(path).convert("RGB")
    img_resized = img.resize(target_size)
    arr = np.array(img_resized).astype(np.float32) / 255.0
    arr = np.expand_dims(arr, axis=0)
    return img, arr

# --------- Main ---------
def main():
    print("\n🔎 Starting usage script\n")
    # Verify model path
    if not os.path.exists(MODEL_PATH):
        print(f"❌ Model file not found at: {MODEL_PATH}")
        print("Please set MODEL_PATH to your .h5 model. Exiting.")
        sys.exit(1)

    # Load model
    try:
        print(f"📦 Loading model from: {MODEL_PATH}")
        model = keras.models.load_model(MODEL_PATH)
        print("📋 Model loaded.")
    except Exception as e:
        print("❌ Failed to load model:", e)
        traceback.print_exc()
        sys.exit(1)

    # Ensure model built
    if not ensure_model_built(model):
        print("❌ Model could not be prepared for Grad-CAM. Exiting.")
        sys.exit(1)

    # Find image
    img_path = find_image_path()
    if img_path is None:
        print("⚠️ No candidate image found. Creating a dummy grayscale image 'test_xray.jpg'...")
        dummy = Image.new('L', (224,224), color=128)
        dummy.save('test_xray.jpg')
        img_path = 'test_xray.jpg'
        print("✅ Created test_xray.jpg")

    print(f"🖼️ Using image: {img_path}")

    try:
        img_pil, img_array = load_and_preprocess_image(img_path)
    except Exception as e:
        print("❌ Failed to load or preprocess image:", e)
        traceback.print_exc()
        sys.exit(1)

    # Quick prediction so model is warmed up
    try:
        print("🔧 Running a quick prediction to ensure model is built...")
        pred = model.predict(img_array, verbose=0)
        print(f"📊 Prediction: {pred}")
    except Exception as e:
        print("⚠️ Prediction failed (model may still be unbuilt):", e)

    # Try generating Grad-CAM heatmap
    try:
        print("🎨 Generating Grad-CAM heatmap...")
        heatmap = get_gradcam_heatmap(model, img_array)

        if heatmap is None:
            print("❌ get_gradcam_heatmap returned None — attempting fallback to image overlay via generate_gradcam_base64/save.")
            # Use generate_gradcam_base64 which itself calls get_gradcam_heatmap or fallback
            b64 = generate_gradcam_base64(model, img_pil, img_array, display_in_terminal=True)
            if b64:
                # Save the base64 image to disk
                import base64
                with open(OUT_PATH, "wb") as f:
                    f.write(base64.b64decode(b64))
                print(f"✅ Saved Grad-CAM image to {OUT_PATH}")
            else:
                print("❌ Fallback generate_gradcam_base64 failed too.")
        else:
            # Display heatmap in terminal
            display_heatmap_terminal_blocks(heatmap, width=60, height=30)

            # Overlay and save image
            saved = save_gradcam_image(model, img_pil, img_array, save_path=OUT_PATH, display_in_terminal=False)
            if saved:
                print(f"✅ Grad-CAM overlay saved to: {OUT_PATH}")
            else:
                print("⚠️ Could not save overlayed image with save_gradcam_image; attempting direct overlay...")

                # Try a direct overlay from available heatmap
                from gradcam_utils import apply_heatmap_on_image  # safe to import function
                overlay = apply_heatmap_on_image(img_pil.resize((heatmap.shape[1], heatmap.shape[0])), heatmap, alpha=0.5)
                overlay.save(OUT_PATH)
                print(f"✅ Direct overlay saved to: {OUT_PATH}")

    except Exception as e:
        print("❌ Unexpected error generating Grad-CAM:", e)
        traceback.print_exc()
        sys.exit(1)

    print("\n✨ Done.\n")

if __name__ == "__main__":
    main()
