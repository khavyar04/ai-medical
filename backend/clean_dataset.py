import os
from PIL import Image

def verify_and_clean_images(data_dir):
    """Remove corrupted images from dataset"""
    
    corrupted = []
    
    for split in ['train', 'validation']:
        for cls in ['normal', 'fracture']:
            folder = os.path.join(data_dir, split, cls)
            
            if not os.path.exists(folder):
                continue
            
            print(f"\nChecking {split}/{cls}...")
            images = [f for f in os.listdir(folder) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))]
            
            for img_name in images:
                img_path = os.path.join(folder, img_name)
                img = None
                
                try:
                    # Try to open and verify the image
                    with Image.open(img_path) as img:
                        img.verify()  # Verify it's not corrupted
                    
                    # Try to actually load it (need to reopen after verify)
                    with Image.open(img_path) as img:
                        img.load()
                    
                except Exception as e:
                    print(f"  ❌ Corrupted: {img_name} - {type(e).__name__}")
                    corrupted.append(img_path)
                    
                    # Make sure image is closed before deletion
                    try:
                        if img is not None:
                            img.close()
                    except:
                        pass
                    
                    # Try to remove with retry
                    try:
                        os.remove(img_path)
                    except PermissionError:
                        print(f"      (Will retry after loop)")
                        # Add to retry list
                        pass
    
    # Retry removing files that were locked
    print("\n🔄 Retrying locked files...")
    for img_path in corrupted:
        if os.path.exists(img_path):
            try:
                os.remove(img_path)
                print(f"  ✓ Removed: {os.path.basename(img_path)}")
            except Exception as e:
                print(f"  ✗ Still locked: {os.path.basename(img_path)}")
                print(f"    Please manually delete this file")
    
    print(f"\n{'='*60}")
    print(f"✅ Cleaning complete!")
    print(f"   Found {len(corrupted)} corrupted images")
    print(f"{'='*60}")
    
    # Show final counts
    print("\nFinal dataset:")
    for split in ['train', 'validation']:
        for cls in ['normal', 'fracture']:
            folder = os.path.join(data_dir, split, cls)
            if os.path.exists(folder):
                count = len([f for f in os.listdir(folder) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))])
                print(f"  {split}/{cls}: {count} images")

if __name__ == '__main__':
    verify_and_clean_images('data/fracture')