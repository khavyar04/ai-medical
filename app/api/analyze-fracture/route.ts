// app/api/analyze-fracture/route.ts
import { NextRequest, NextResponse } from 'next/server';

const FLASK_API_URL = 'http://127.0.0.1:5001';

// GET request - Health check
export async function GET() {
    try {
        console.log('🔍 Testing Flask backend connection...');

        const response = await fetch(`${FLASK_API_URL}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            console.error('❌ Flask backend not responding');
            return NextResponse.json(
                {
                    error: 'Flask backend is not responding',
                    hint: 'Make sure Flask is running on port 5001',
                    details: `Status: ${response.status}`
                },
                { status: 503 }
            );
        }

        const data = await response.json();
        console.log('✅ Flask backend connected:', data);

        return NextResponse.json({
            fracture_service: {
                status: data.status === 'healthy' ? 'healthy' : 'unhealthy',
                model_loaded: data.model_loaded,
                model_path: data.model_path
            }
        });
    } catch (error) {
        console.error('❌ Connection error:', error);
        return NextResponse.json(
            {
                error: 'Cannot connect to Flask backend',
                hint: 'Start Flask server with: python fracture_app.py',
                details: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 503 }
        );
    }
}

// POST request - Analyze image
export async function POST(request: NextRequest) {
    try {
        console.log('📤 Forwarding image to Flask backend...');

        // Get form data from request
        const formData = await request.formData();
        const image = formData.get('image');

        if (!image) {
            console.error('❌ No image in request');
            return NextResponse.json(
                { error: 'No image provided', success: false },
                { status: 400 }
            );
        }

        console.log('📷 Image received, sending to Flask...');

        // Forward to Flask backend
        const flaskFormData = new FormData();
        flaskFormData.append('image', image);

        // ✅ FIXED: Changed from /api/analyze to /predict
        const response = await fetch(`${FLASK_API_URL}/predict`, {
            method: 'POST',
            body: flaskFormData,
        });

        if (!response.ok) {
            console.error(`❌ Flask returned error: ${response.status}`);
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            return NextResponse.json(
                {
                    error: errorData.error || 'Analysis failed',
                    hint: errorData.message || errorData.suggestion || 'Check Flask logs',
                    success: false
                },
                { status: response.status }
            );
        }

        const result = await response.json();
        console.log('✅ Analysis successful:', result);
        console.log('📊 Probabilities:', {
            fracture: result.probability_fracture,
            normal: result.probability_normal
        });

        // Ensure all fields are present
        const formattedResult = {
            success: result.success !== false,
            label: result.label || 'Unknown',
            probability_fracture: result.probability_fracture || 0,
            probability_normal: result.probability_normal || 0,
            confidence: result.confidence || 0,
            uncertainty_level: result.uncertainty_level || 'uncertain',
            clinical_recommendation: result.clinical_recommendation || 'Consult a specialist',
            gradcam_base64: result.gradcam_base64 || null,
            timestamp: result.timestamp || new Date().toISOString(),
            note: result.note || undefined
        };

        console.log('📤 Sending to frontend:', formattedResult);

        return NextResponse.json(formattedResult);

    } catch (error) {
        console.error('❌ Error in API route:', error);
        return NextResponse.json(
            {
                error: 'Failed to process request',
                hint: 'Make sure Flask server is running on port 5001',
                details: error instanceof Error ? error.message : 'Unknown error',
                success: false
            },
            { status: 500 }
        );
    }
}