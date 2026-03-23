"""
Quick server without OCR - just to test connectivity
Run this first to verify Flask is working
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import io

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

print("="*80)
print("🚀 QUICK TEST SERVER (No OCR)")
print("="*80)

@app.route("/")
def home():
    return """
    <html>
        <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h1 style="color: green;">✅ Backend Server is Running!</h1>
            <p style="font-size: 18px;">Flask is working on port 5010</p>
            <hr>
            <p><a href="/health" style="font-size: 16px;">Test Health Endpoint</a></p>
        </body>
    </html>
    """

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "message": "Quick test server - OCR not loaded",
        "server": "Flask",
        "port": 5010
    }), 200

@app.route("/api/parse-document", methods=["POST"])
def parse_document():
    """Test endpoint without actual OCR"""
    
    if "file" not in request.files:
        return jsonify({
            "success": False,
            "error": "No file provided"
        }), 400
    
    file = request.files["file"]
    
    if file.filename == "":
        return jsonify({
            "success": False,
            "error": "Empty filename"
        }), 400
    
    # Just read the file to verify upload works
    try:
        content = file.read()
        file_size = len(content)
        
        # Try to open as image
        try:
            img = Image.open(io.BytesIO(content))
            img_info = f"{img.format} {img.size[0]}x{img.size[1]}"
        except:
            img_info = "Not an image or PDF"
        
        print(f"📄 Received: {file.filename} ({file_size} bytes) - {img_info}")
        
        # Return mock response
        return jsonify({
            "success": True,
            "doc_type": "test",
            "message": "File received successfully! (OCR not active in quick mode)",
            "file_info": {
                "name": file.filename,
                "size": file_size,
                "type": img_info
            },
            "pages": [{
                "page_index": 0,
                "ocr_lines": [],
                "avg_easyocr_confidence": 1.0,
                "raw_text": "Test mode - upload successful but OCR not loaded",
                "trocr_text": None,
                "used_trocr": False,
                "doc_type_guess": "test",
                "prescription_entities": [],
                "lab_results": []
            }]
        }), 200
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == "__main__":
    print("\n🚀 Starting server...")
    print("📍 URL: http://127.0.0.1:5010")
    print("💚 Health: http://127.0.0.1:5010/health")
    print("="*80 + "\n")
    
    app.run(host="127.0.0.1", port=5010, debug=True)