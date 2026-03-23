"""
test_backend.py - Test if backend is working
Run this in your backend folder: python test_backend.py
"""

import requests
import os
from PIL import Image
import io

print("=" * 60)
print("🔍 TESTING FRACTURE DETECTION BACKEND")
print("=" * 60)

# Test 1: Health Check
print("\n1️⃣ Testing health endpoint...")
try:
    response = requests.get("http://localhost:5001/health")
    if response.status_code == 200:
        print("✅ Backend is running!")
        data = response.json()
        print(f"   Model loaded: {data.get('model_loaded')}")
        print(f"   Model path: {data.get('model_path')}")
    else:
        print(f"❌ Backend returned status {response.status_code}")
        print(f"   Response: {response.text}")
except requests.exceptions.ConnectionError:
    print("❌ Cannot connect to backend!")
    print("   Make sure Flask is running: python fracture_app.py")
    exit(1)

# Test 2: Check if we can send a test image
print("\n2️⃣ Testing image analysis...")

# Create a simple test image
test_img = Image.new('RGB', (224, 224), color='white')
img_bytes = io.BytesIO()
test_img.save(img_bytes, format='PNG')
img_bytes.seek(0)

try:
    files = {'image': ('test.png', img_bytes, 'image/png')}
    response = requests.post("http://localhost:5001/api/analyze", files=files)
    
    if response.status_code == 200:
        print("✅ Analysis endpoint working!")
        data = response.json()
        print(f"   Success: {data.get('success')}")
        print(f"   Label: {data.get('label')}")
        print(f"   Confidence: {data.get('confidence')}")
        print(f"   Grad-CAM: {'Generated' if data.get('gradcam_base64') else 'Not generated'}")
    else:
        print(f"❌ Analysis failed with status {response.status_code}")
        print(f"   Response: {response.text}")
except Exception as e:
    print(f"❌ Error during analysis: {e}")

print("\n" + "=" * 60)
print("✅ BACKEND TEST COMPLETE")
print("=" * 60)
print("\nIf all tests passed, your backend is working correctly.")
print("The issue might be in your Next.js frontend or API route.")
print("\nNext step: Check browser console for frontend errors.")