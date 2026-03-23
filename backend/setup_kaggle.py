"""
setup_kaggle.py - Setup Kaggle API for dataset download
"""

import os
import json
import sys

def setup_kaggle():
    """Setup Kaggle API credentials"""
    
    print("="*80)
    print("🔑 KAGGLE API SETUP")
    print("="*80)
    
    # Check if kaggle is installed
    try:
        import kaggle
        print("✅ Kaggle package is installed")
    except ImportError:
        print("❌ Kaggle package not installed")
        print("\nInstall with:")
        print("  pip install kaggle")
        return False
    
    # Check for kaggle.json
    kaggle_dir = os.path.expanduser('~/.kaggle')
    kaggle_json_path = os.path.join(kaggle_dir, 'kaggle.json')
    
    if os.path.exists(kaggle_json_path):
        print(f"✅ Kaggle credentials found at: {kaggle_json_path}")
        
        # Test credentials
        try:
            from kaggle.api.kaggle_api_extended import KaggleApi
            api = KaggleApi()
            api.authenticate()
            print("✅ Kaggle authentication successful!")
            
            # Get username
            with open(kaggle_json_path, 'r') as f:
                creds = json.load(f)
                print(f"   Username: {creds.get('username', 'unknown')}")
            
            return True
            
        except Exception as e:
            print(f"❌ Authentication failed: {e}")
            return False
    
    else:
        print(f"❌ Kaggle credentials not found")
        print(f"\n📋 Setup Instructions:")
        print(f"\n1. Go to: https://www.kaggle.com/account")
        print(f"2. Scroll to 'API' section")
        print(f"3. Click 'Create New Token'")
        print(f"4. Download kaggle.json")
        print(f"\n5. Place it at: {kaggle_json_path}")
        print(f"\nOn Windows:")
        print(f"  - Create folder: {kaggle_dir}")
        print(f"  - Move kaggle.json there")
        print(f"\nOn Linux/Mac:")
        print(f"  mkdir -p ~/.kaggle")
        print(f"  mv ~/Downloads/kaggle.json ~/.kaggle/")
        print(f"  chmod 600 ~/.kaggle/kaggle.json")
        
        # Offer interactive setup
        print("\n" + "="*80)
        setup_now = input("Do you have kaggle.json downloaded? (y/n): ").strip().lower()
        
        if setup_now == 'y':
            json_path = input("Enter path to kaggle.json: ").strip()
            
            if os.path.exists(json_path):
                try:
                    # Create .kaggle directory
                    os.makedirs(kaggle_dir, exist_ok=True)
                    
                    # Copy kaggle.json
                    import shutil
                    shutil.copy(json_path, kaggle_json_path)
                    
                    # Set permissions (Unix-like systems)
                    if os.name != 'nt':
                        os.chmod(kaggle_json_path, 0o600)
                    
                    print(f"✅ Kaggle credentials installed to: {kaggle_json_path}")
                    
                    # Test
                    from kaggle.api.kaggle_api_extended import KaggleApi
                    api = KaggleApi()
                    api.authenticate()
                    print("✅ Authentication successful!")
                    return True
                    
                except Exception as e:
                    print(f"❌ Setup failed: {e}")
                    return False
            else:
                print(f"❌ File not found: {json_path}")
                return False
        
        return False

if __name__ == '__main__':
    success = setup_kaggle()
    
    if success:
        print("\n" + "="*80)
        print("✅ KAGGLE SETUP COMPLETE!")
        print("="*80)
        print("\nNext steps:")
        print("1. Run: python download_data.py")
        print("2. Then: python train_model.py")
        print("="*80)
    else:
        print("\n" + "="*80)
        print("❌ SETUP INCOMPLETE")
        print("="*80)
        print("\nPlease complete the setup steps above and try again.")
        sys.exit(1)