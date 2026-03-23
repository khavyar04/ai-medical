"""
Debug server to identify startup issues
"""
import sys
print(f"Python version: {sys.version}")
print(f"Python path: {sys.executable}")
print("-" * 80)

# Test imports one by one
print("Testing imports...")

try:
    import flask
    print(f"✅ Flask {flask.__version__}")
except Exception as e:
    print(f"❌ Flask: {e}")
    sys.exit(1)

try:
    from flask_cors import CORS
    print(f"✅ Flask-CORS")
except Exception as e:
    print(f"❌ Flask-CORS: {e}")
    sys.exit(1)

try:
    import numpy as np
    print(f"✅ NumPy {np.__version__}")
except Exception as e:
    print(f"❌ NumPy: {e}")
    sys.exit(1)

try:
    from PIL import Image
    print(f"✅ Pillow")
except Exception as e:
    print(f"❌ Pillow: {e}")
    sys.exit(1)

print("\nTrying to import EasyOCR (this may take a while on first run)...")
try:
    import easyocr
    print(f"✅ EasyOCR imported")
    
    print("\nInitializing EasyOCR reader...")
    print("(First run will download models - may take 5-10 minutes)")
    reader = easyocr.Reader(['en'], gpu=False, verbose=True)
    print(f"✅ EasyOCR reader initialized")
    
except Exception as e:
    print(f"⚠️  EasyOCR failed: {e}")
    print("\nContinuing without EasyOCR...")
    reader = None

print("-" * 80)
print("\nStarting minimal Flask server...")

from flask import Flask, jsonify

app = Flask(__name__)
CORS(app)

@app.route("/health")
def health():
    return jsonify({
        "status": "healthy",
        "message": "Server is working!",
        "easyocr_loaded": reader is not None
    })

@app.route("/")
def home():
    return """
    <html>
        <body style="font-family: Arial; padding: 40px;">
            <h1>✅ Flask Server is Running!</h1>
            <p>Backend is working on port 5010</p>
            <p><a href="/health">Check Health Status</a></p>
        </body>
    </html>
    """

if __name__ == "__main__":
    print("\n" + "="*80)
    print("🚀 DEBUG SERVER STARTING")
    print("="*80)
    print("URL: http://127.0.0.1:5010")
    print("Health: http://127.0.0.1:5010/health")
    print("="*80 + "\n")
    
    try:
        app.run(host="127.0.0.1", port=5010, debug=False, use_reloader=False)
    except Exception as e:
        print(f"\n❌ Server failed to start: {e}")
        import traceback
        traceback.print_exc()