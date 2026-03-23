"""
Create a larger sample dataset for testing the training pipeline
This creates synthetic X-ray-like images for development/testing
"""

import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

def create_xray_like_image(is_fracture=False, size=(224, 224)):
    """Create a synthetic X-ray-like image"""
    # Create grayscale base
    img = Image.new('RGB', size, color=(20, 20, 20))
    draw = ImageDraw.Draw(img)
    
    # Add bone-like structure (lighter gray)
    bone_color = (150, 150, 150)
    center_x, center_y = size[0] // 2, size[1] // 2
    
    # Draw bone shape
    bone_width = size[0] // 3
    bone_points = [
        (center_x - bone_width // 2, center_y - size[1] // 3),
        (center_x + bone_width // 2, center_y - size[1] // 3),
        (center_x + bone_width // 2, center_y + size[1] // 3),
        (center_x - bone_width // 2, center_y + size[1] // 3)
    ]
    draw.polygon(bone_points, fill=bone_color)
    
    # Add some texture
    pixels = np.array(img)
    noise = np.random.normal(0, 15, pixels.shape).astype(np.int16)
    pixels = np.clip(pixels.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    img = Image.fromarray(pixels)
    
    # If fracture, add a dark line (crack)
    if is_fracture:
        draw = ImageDraw.Draw(img)
        fracture_y = center_y + np.random.randint(-30, 30)
        fracture_color = (80, 80, 80)
        draw.line([
            (center_x - bone_width // 3, fracture_y),
            (center_x + bone_width // 3, fracture_y)
        ], fill=fracture_color, width=3)
    
    # Apply blur for more realistic look
    img = img.filter(ImageFilter.GaussianBlur(radius=1))
    
    return img

def clear_old_samples():
    """Clear old sample images"""
    for class_name in ['Normal', 'Fracture']:
        class_dir = Path(f'data/{class_name}')
        if class_dir.exists():
            for old_file in class_dir.glob('sample_*.jpg'):
                old_file.unlink()
                print(f"   🗑️ Deleted: {old_file.name}")

def create_sample_dataset(num_per_class=100):
    """Create sample dataset with specified number of images per class"""
    print("=" * 60)
    print("🎨 CREATING ENHANCED SAMPLE DATASET")
    print("=" * 60)
    print(f"📊 Generating {num_per_class} images per class...")
    
    # Create directories
    for class_name in ['Normal', 'Fracture']:
        class_dir = Path(f'data/{class_name}')
        class_dir.mkdir(parents=True, exist_ok=True)
    
    # Clear old samples
    print("\n🧹 Cleaning old sample images...")
    clear_old_samples()
    
    # Generate Normal images
    print("\n📸 Creating Normal X-rays...")
    for i in range(num_per_class):
        img = create_xray_like_image(is_fracture=False)
        img.save(f'data/Normal/sample_normal_{i:03d}.jpg', quality=95)
        
        if (i + 1) % 20 == 0 or (i + 1) == num_per_class:
            print(f"      ✓ {i + 1}/{num_per_class} Normal images created")
    
    # Generate Fracture images
    print("\n📸 Creating Fracture X-rays...")
    for i in range(num_per_class):
        img = create_xray_like_image(is_fracture=True)
        img.save(f'data/Fracture/sample_fracture_{i:03d}.jpg', quality=95)
        
        if (i + 1) % 20 == 0 or (i + 1) == num_per_class:
            print(f"      ✓ {i + 1}/{num_per_class} Fracture images created")
    
    print("\n" + "=" * 60)
    print("✅ DATASET CREATED SUCCESSFULLY!")
    print("=" * 60)
    print(f"📊 Dataset Summary:")
    print(f"   Normal:   {num_per_class} images")
    print(f"   Fracture: {num_per_class} images")
    print(f"   Total:    {num_per_class * 2} images")
    print("\n⚠️ Note: These are synthetic images for testing only!")
    print("   For production use, replace with real X-ray datasets.")

def main():
    print("\n" + "=" * 60)
    print("🦴 SAMPLE DATASET GENERATOR")
    print("=" * 60)
    
    print("\n📋 How many images per class do you want?")
    print("   • Minimum: 50 (for basic testing)")
    print("   • Recommended: 100 (good for training)")
    print("   • Maximum: 500 (takes longer but better results)")
    
    try:
        user_input = input("\nEnter number per class [default: 100]: ").strip()
        num_images = int(user_input) if user_input else 100
        
        if num_images < 20:
            print("⚠️ Too few images! Using minimum of 50.")
            num_images = 50
        elif num_images > 500:
            print("⚠️ That's a lot! Limiting to 500.")
            num_images = 500
        
        print(f"\n✓ Creating {num_images} images per class...")
        
    except ValueError:
        print("⚠️ Invalid input. Using default: 100")
        num_images = 100
    except KeyboardInterrupt:
        print("\n\n❌ Cancelled by user.")
        return
    
    create_sample_dataset(num_images)
    
    print("\n" + "=" * 60)
    print("🚀 NEXT STEP: TRAIN THE MODEL")
    print("=" * 60)
    print("Run this command:")
    print("   python train_fracture_model.py")
    print("=" * 60)

if __name__ == '__main__':
    main()