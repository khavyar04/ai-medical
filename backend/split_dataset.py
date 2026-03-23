import os
import shutil

# Source paths
KAGGLE_PATH = r"C:/Users/khavy/Downloads/archive/Bone_Fracture_Binary_Classification/Bone_Fracture_Binary_Classification"
OUTPUT_PATH = "data/fracture"

def copy_dataset():
    """Copy the pre-split Kaggle dataset"""
    
    print("Copying Kaggle dataset...")
    print(f"Source: {KAGGLE_PATH}")
    print(f"Destination: {OUTPUT_PATH}\n")
    
    # The dataset is already split into train/val/test
    # We'll use train for training and val for validation
    
    # Map Kaggle structure to our structure
    mappings = [
        # (source_folder, dest_split, source_class, dest_class)
        ('train', 'train', 'fractured', 'fracture'),
        ('train', 'train', 'not fractured', 'normal'),
        ('val', 'validation', 'fractured', 'fracture'),
        ('val', 'validation', 'not fractured', 'normal'),
    ]
    
    for source_split, dest_split, source_class, dest_class in mappings:
        source_path = os.path.join(KAGGLE_PATH, source_split, source_class)
        dest_path = os.path.join(OUTPUT_PATH, dest_split, dest_class)
        
        # Check if source exists
        if not os.path.exists(source_path):
            print(f"⚠️  Skipping {source_path} (not found)")
            continue
        
        # Create destination
        os.makedirs(dest_path, exist_ok=True)
        
        # Get all images
        images = [f for f in os.listdir(source_path) 
                 if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))]
        
        print(f"Copying {dest_split}/{dest_class}: {len(images)} images")
        
        # Copy images
        for i, img in enumerate(images, 1):
            if i % 100 == 0:
                print(f"  Progress: {i}/{len(images)}")
            
            shutil.copy2(
                os.path.join(source_path, img),
                os.path.join(dest_path, img)
            )
    
    print("\n✅ Dataset copied successfully!\n")
    print("Final structure:")
    for split in ['train', 'validation']:
        for cls in ['normal', 'fracture']:
            path = os.path.join(OUTPUT_PATH, split, cls)
            if os.path.exists(path):
                count = len(os.listdir(path))
                print(f"  {split}/{cls}: {count} images")

if __name__ == '__main__':
    copy_dataset()