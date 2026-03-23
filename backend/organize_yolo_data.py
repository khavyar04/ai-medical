import os
import shutil
from pathlib import Path

# Paths
YOLO_DIR = "temp_dataset/BoneFractureYolo8/train/images"
OUTPUT_DIR = "data/train"

# Create output dirs
os.makedirs(f"{OUTPUT_DIR}/Normal", exist_ok=True)
os.makedirs(f"{OUTPUT_DIR}/Fracture", exist_ok=True)

print("Organizing images...")
print("=" * 60)

# You'll need to manually categorize or use YOLO labels
# For now, let's assume filenames contain 'fracture' or 'normal'
for img_file in os.listdir(YOLO_DIR):
    if img_file.lower().endswith(('.jpg', '.jpeg', '.png')):
        src = os.path.join(YOLO_DIR, img_file)
        
        # Categorize based on filename (adjust this logic)
        if 'fracture' in img_file.lower() or 'broken' in img_file.lower():
            dst = os.path.join(OUTPUT_DIR, "Fracture", img_file)
        else:
            dst = os.path.join(OUTPUT_DIR, "Normal", img_file)
        
        shutil.copy(src, dst)
        print(f"Copied: {img_file}")

print("=" * 60)
print("✅ Done! Check data/train/ folder")