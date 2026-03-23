import os
import requests
import zipfile
from tqdm import tqdm

def download_file(url, filename):
    """Download file with progress bar"""
    response = requests.get(url, stream=True)
    total_size = int(response.headers.get('content-length', 0))
    
    with open(filename, 'wb') as file, tqdm(
        desc=filename,
        total=total_size,
        unit='iB',
        unit_scale=True,
        unit_divisor=1024,
    ) as bar:
        for data in response.iter_content(chunk_size=1024):
            size = file.write(data)
            bar.update(size)

def download_kaggle_dataset():
    """Instructions to download from Kaggle"""
    print("=" * 60)
    print("📦 DOWNLOADING FRACTURE DATASET")
    print("=" * 60)
    print("\nOption 1: Manual Download (Recommended)")
    print("1. Go to: https://www.kaggle.com/datasets/bmadushanirodrigo/fracture-multi-region-x-ray-data")
    print("2. Click 'Download' (requires free Kaggle account)")
    print("3. Extract the ZIP file")
    print("4. Move images to backend/dataset/ folder structure")
    print("\nOption 2: Use Kaggle API")
    print("1. Install: pip install kaggle")
    print("2. Setup API key from Kaggle account settings")
    print("3. Run: kaggle datasets download -d bmadushanirodrigo/fracture-multi-region-x-ray-data")
    print("=" * 60)

if __name__ == "__main__":
    download_kaggle_dataset() 