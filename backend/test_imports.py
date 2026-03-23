"""Test script to verify all dependencies"""

print("Testing imports...")
print("-" * 50)

try:
    import numpy
    print(f"✅ NumPy {numpy.__version__}")
except Exception as e:
    print(f"❌ NumPy: {e}")

try:
    import skimage
    print(f"✅ scikit-image {skimage.__version__}")
except Exception as e:
    print(f"❌ scikit-image: {e}")

try:
    import cv2
    print(f"✅ OpenCV {cv2.__version__}")
except Exception as e:
    print(f"❌ OpenCV: {e}")

try:
    import easyocr
    print(f"✅ EasyOCR")
except Exception as e:
    print(f"❌ EasyOCR: {e}")

try:
    from PIL import Image
    print(f"✅ Pillow")
except Exception as e:
    print(f"❌ Pillow: {e}")

try:
    import flask
    print(f"✅ Flask {flask.__version__}")
except Exception as e:
    print(f"❌ Flask: {e}")

print("-" * 50)
print("\nIf all show ✅, you're ready to run the server!")