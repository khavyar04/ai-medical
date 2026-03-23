"""
run_complete_workflow.py - Complete end-to-end workflow
Run this for a complete setup from scratch
"""

import os
import sys
import subprocess

def run_command(cmd, description):
    """Run a command and handle errors"""
    print("\n" + "="*80)
    print(f"🚀 {description}")
    print("="*80)
    print(f"Running: {cmd}")
    print()
    
    try:
        result = subprocess.run(cmd, shell=True, check=True)
        print(f"\n✅ {description} - Complete!")
        return True
    except subprocess.CalledProcessError as e:
        print(f"\n❌ {description} - Failed!")
        print(f"Error: {e}")
        return False
    except KeyboardInterrupt:
        print(f"\n⚠️  {description} - Interrupted by user")
        return False

def check_dependencies():
    """Check if required packages are installed"""
    print("\n" + "="*80)
    print("🔍 CHECKING DEPENDENCIES")
    print("="*80)
    
    required = [
        'tensorflow',
        'numpy',
        'pillow',
        'matplotlib',
        'opencv-python',
        'flask',
        'flask-cors',
        'scikit-learn',
        'kaggle'
    ]
    
    missing = []
    
    for package in required:
        try:
            if package == 'opencv-python':
                import cv2
            elif package == 'pillow':
                import PIL
            else:
                __import__(package.replace('-', '_'))
            print(f"✅ {package}")
        except ImportError:
            print(f"❌ {package} - Not installed")
            missing.append(package)
    
    if missing:
        print(f"\n⚠️  Missing packages: {', '.join(missing)}")
        install = input("\nInstall missing packages? (y/n): ").strip().lower()
        
        if install == 'y':
            print("\n📦 Installing packages...")
            cmd = f"pip install {' '.join(missing)}"
            success = run_command(cmd, "Install Dependencies")
            return success
        else:
            print("\n❌ Cannot proceed without required packages")
            return False
    
    print("\n✅ All dependencies installed!")
    return True

def main():
    """Main workflow"""
    
    print("="*80)
    print("🦴 FRACTURE DETECTION - COMPLETE WORKFLOW")
    print("="*80)
    print("\nThis script will:")
    print("  1. Check dependencies")
    print("  2. Setup Kaggle API")
    print("  3. Download dataset")
    print("  4. Train model")
    print("  5. Test model")
    print("="*80)
    
    proceed = input("\nProceed? (y/n): ").strip().lower()
    if proceed != 'y':
        print("❌ Workflow cancelled")
        sys.exit(0)
    
    # Step 1: Check dependencies
    if not check_dependencies():
        print("\n❌ Dependency check failed")
        sys.exit(1)
    
    # Step 2: Setup Kaggle
    if not os.path.exists(os.path.expanduser('~/.kaggle/kaggle.json')):
        print("\n📋 Kaggle API not setup")
        if not run_command("python setup_kaggle.py", "Setup Kaggle API"):
            print("\n❌ Please setup Kaggle manually:")
            print("   1. Go to: https://www.kaggle.com/account")
            print("   2. Create API token")
            print("   3. Run: python setup_kaggle.py")
            sys.exit(1)
    else:
        print("\n✅ Kaggle API already setup")
    
    # Step 3: Download dataset
    if not os.path.exists('data/train') or not os.listdir('data/train'):
        print("\n📥 Dataset not found")
        if not run_command("python download_data.py", "Download Dataset"):
            print("\n❌ Dataset download failed")
            print("   You can download manually and run:")
            print("   python train_model.py")
            sys.exit(1)
    else:
        print("\n✅ Dataset already downloaded")
        
        # Count images
        total_images = 0
        for root, dirs, files in os.walk('data/train'):
            total_images += len([f for f in files if f.lower().endswith(('.jpg', '.jpeg', '.png'))])
        
        print(f"   Total images: {total_images}")
        
        if total_images == 0:
            print("\n⚠️  No images found. Downloading dataset...")
            if not run_command("python download_data.py", "Download Dataset"):
                sys.exit(1)
    
    # Step 4: Train model
    if not os.path.exists('models/fracture_effnetb0_best.h5'):
        print("\n🏋️  Model not found. Starting training...")
        if not run_command("python train_model.py", "Train Model"):
            print("\n❌ Training failed")
            print("   Please check errors above and try again")
            sys.exit(1)
    else:
        print("\n✅ Model already trained")
        retrain = input("   Retrain? (y/n): ").strip().lower()
        
        if retrain == 'y':
            # Backup old model
            import shutil
            if os.path.exists('models/fracture_effnetb0_best.h5'):
                backup = 'models/fracture_effnetb0_backup.h5'
                shutil.copy('models/fracture_effnetb0_best.h5', backup)
                print(f"   Old model backed up to: {backup}")
            
            if not run_command("python train_model.py", "Train Model"):
                sys.exit(1)
    
    # Step 5: Test model
    print("\n🧪 Testing model...")
    test = input("Test with a sample image? (y/n): ").strip().lower()
    
    if test == 'y':
        # Find a test image
        test_image = None
        for root, dirs, files in os.walk('data/train'):
            for f in files:
                if f.lower().endswith(('.jpg', '.jpeg', '.png')):
                    test_image = os.path.join(root, f)
                    break
            if test_image:
                break
        
        if test_image:
            print(f"\n📸 Testing with: {test_image}")
            run_command(f"python predict_cnn.py {test_image}", "Test Prediction")
        else:
            print("\n⚠️  No test images found")
    
    # Final summary
    print("\n" + "="*80)
    print("🎉 WORKFLOW COMPLETE!")
    print("="*80)
    
    print("\n✅ Setup Summary:")
    print(f"   ✓ Dependencies installed")
    print(f"   ✓ Kaggle API configured")
    print(f"   ✓ Dataset downloaded")
    print(f"   ✓ Model trained")
    
    print("\n📋 Next Steps:")
    print("   1. Test model: python predict_cnn.py <image_path>")
    print("   2. Start backend: python fracture_app.py")
    print("   3. Access API: http://localhost:5001")
    
    print("\n📊 Model Location:")
    print(f"   models/fracture_effnetb0_best.h5")
    
    print("\n📈 Training History:")
    if os.path.exists('training_history.png'):
        print(f"   training_history.png")
    
    print("\n" + "="*80)
    
    # Offer to start backend
    start_backend = input("\nStart backend server now? (y/n): ").strip().lower()
    
    if start_backend == 'y':
        print("\n🚀 Starting backend server...")
        print("   Press Ctrl+C to stop")
        run_command("python fracture_app.py", "Start Backend")

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Workflow interrupted by user")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Workflow error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)