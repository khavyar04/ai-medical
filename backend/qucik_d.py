"""
Quick Diagnosis - Test model with your current X-ray
Run this with the same X-ray image to see what the model is actually outputting
"""

import numpy as np
from PIL import Image
import sys

def load_and_test(image_path):
    """Load model and test with image"""
    
    print("="*80)
    print("🔬 QUICK MODEL DIAGNOSIS")
    print("="*80)
    
    # Load model
    print("\n1️⃣ Loading model...")
    try:
        import tensorflow as tf
        from tensorflow import keras
        
        MODEL_PATH = 'models/fracture_effnetb0_best.h5'
        model = keras.models.load_model(MODEL_PATH, compile=False)
        print(f"✅ Model loaded")
        print(f"   Output shape: {model.output_shape}")
        print(f"   Number of classes: {model.output_shape[-1]}")
    except Exception as e:
        print(f"❌ Error loading model: {e}")
        return
    
    # Load and preprocess image
    print(f"\n2️⃣ Loading image: {image_path}")
    try:
        img = Image.open(image_path)
        if img.mode != 'RGB':
            img = img.convert('RGB')
        img = img.resize((224, 224))
        img_array = np.array(img).astype('float32') / 255.0
        img_array = np.expand_dims(img_array, axis=0)
        print(f"✅ Image loaded and preprocessed")
        print(f"   Shape: {img_array.shape}")
    except Exception as e:
        print(f"❌ Error loading image: {e}")
        return
    
    # Make prediction
    print(f"\n3️⃣ Running prediction...")
    prediction = model.predict(img_array, verbose=0)
    probs = prediction[0]
    
    print(f"✅ Prediction complete")
    print(f"\n{'='*80}")
    print("📊 RAW MODEL OUTPUT:")
    print(f"{'='*80}")
    print(f"Number of output classes: {len(probs)}")
    print(f"Raw probabilities: {probs}")
    print(f"\nClass 0: {probs[0]:.4f} ({probs[0]*100:.2f}%)")
    print(f"Class 1: {probs[1]:.4f} ({probs[1]*100:.2f}%)")
    if len(probs) > 2:
        print(f"Class 2: {probs[2]:.4f} ({probs[2]*100:.2f}%)")
    
    predicted_idx = np.argmax(probs)
    print(f"\nHighest probability: Class {predicted_idx} = {probs[predicted_idx]*100:.2f}%")
    
    # Show all possible interpretations
    print(f"\n{'='*80}")
    print("🔍 ALL POSSIBLE INTERPRETATIONS:")
    print(f"{'='*80}\n")
    
    if len(probs) == 3:
        mappings = [
            ("Mapping 1", {0: "Normal", 1: "Fracture", 2: "Other"}),
            ("Mapping 2", {0: "Fracture", 1: "Normal", 2: "Other"}),
            ("Mapping 3", {0: "Fracture", 1: "Other", 2: "Normal"}),
            ("Mapping 4", {0: "Normal", 1: "Other", 2: "Fracture"}),
            ("Mapping 5", {0: "Other", 1: "Fracture", 2: "Normal"}),
            ("Mapping 6", {0: "Other", 1: "Normal", 2: "Fracture"}),
        ]
        
        for name, mapping in mappings:
            pred_label = mapping[predicted_idx]
            print(f"{name}: {mapping}")
            print(f"  → Prediction: {pred_label} ({probs[predicted_idx]*100:.2f}%)")
            print(f"  → Distribution: {mapping[0]}={probs[0]*100:.1f}%, {mapping[1]}={probs[1]*100:.1f}%, {mapping[2]}={probs[2]*100:.1f}%")
            print()
    
    # Provide recommendations
    print(f"{'='*80}")
    print("💡 RECOMMENDATIONS:")
    print(f"{'='*80}\n")
    
    print("Based on your screenshot showing:")
    print("  - Fracture: 54.8%")
    print("  - Normal: 14.8%")
    print()
    print("And the raw probabilities shown above, you need to find which mapping")
    print("matches these percentages when INVERTED.")
    print()
    print("LOOK FOR:")
    print("  - Which class has ~54.8% probability?")
    print("  - Which class has ~14.8% probability?")
    print()
    print("Then SWAP them! If Class 0 = 54.8%, it's probably Normal (not Fracture)")
    print()
    
    # Smart suggestion
    if len(probs) == 3:
        print("SMART SUGGESTION:")
        # Find which classes have similar values to screenshot
        for i, prob in enumerate(probs):
            if 0.50 <= prob <= 0.60:
                print(f"  Class {i} ≈ 54.8% → This is probably NORMAL (currently labeled as Fracture)")
            if 0.10 <= prob <= 0.20:
                print(f"  Class {i} ≈ 14.8% → This is probably FRACTURE (currently labeled as Normal)")
        
        print("\n🔧 TRY THIS MAPPING:")
        # Make educated guess
        high_prob_idx = np.argmax(probs)
        low_prob_idx = np.argmin(probs)
        mid_prob_idx = [i for i in range(3) if i not in [high_prob_idx, low_prob_idx]][0]
        
        print(f"class_labels = {{")
        print(f"    {high_prob_idx}: \"Normal\",    # Class {high_prob_idx} (highest prob {probs[high_prob_idx]*100:.1f}%)")
        print(f"    {low_prob_idx}: \"Fracture\",  # Class {low_prob_idx} (lowest prob {probs[low_prob_idx]*100:.1f}%)")
        print(f"    {mid_prob_idx}: \"Other\"      # Class {mid_prob_idx} (middle prob {probs[mid_prob_idx]*100:.1f}%)")
        print(f"}}")
        print(f"\nprob_normal = float(probs[{high_prob_idx}])")
        print(f"prob_fracture = float(probs[{low_prob_idx}])")
        print(f"prob_other = float(probs[{mid_prob_idx}])")
    
    print(f"\n{'='*80}\n")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        image_path = sys.argv[1]
    else:
        # Default path - update this with your actual image path
        image_path = "test_xray.jpg"
        print(f"Usage: python quick_diagnosis.py <path_to_xray_image>")
        print(f"Using default: {image_path}\n")
    
    load_and_test("C:/Users/khavy/Downloads/download (8).jpeg")