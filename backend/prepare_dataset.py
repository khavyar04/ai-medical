import os
import shutil
from pathlib import Path

def organize_dataset(source_folder, dest_folder):
    """
    Organize images into train/val/test folders
    
    Args:
        source_folder: Folder containing all your images
        dest_folder: Output folder (will create dataset structure)
    """
    
    # Create folders
    folders = [
        'dataset/train/Normal',
        'dataset/train/Fracture',
        'dataset/val/Normal',
        'dataset/val/Fracture',
        'dataset/test/Normal',
        'dataset/test/Fracture'
    ]
    
    for folder in folders:
        os.makedirs(folder, exist_ok=True)
        print(f"✅ Created {folder}")
    
    print("\n📁 Folder structure created!")
    print("Now manually copy your images into the appropriate folders:")
    print("  - Normal X-rays → dataset/train/Normal/")
    print("  - Fracture X-rays → dataset/train/Fracture/")
    print("\nMake sure to split some images into val/ and test/ folders too!")

if __name__ == "__main__":
    organize_dataset("source_images", "dataset")