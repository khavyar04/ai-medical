import { NextRequest, NextResponse } from 'next/server';

const FLASK_API_URL = process.env.FLASK_API_URL || 'http://localhost:5000';

export async function POST(request: NextRequest) {
    try {
        const { sessionId, imageBase64, symptoms, history } = await request.json();

        // Analyze image with Flask CNN
        const analysisResponse = await fetch(`${FLASK_API_URL}/api/analyze-image`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                image: imageBase64
            }),
        });

        if (!analysisResponse.ok) {
            throw new Error('Failed to analyze image');
        }

        const analysisResult = await analysisResponse.json();

        // Combine with patient symptoms and history
        const combinedAnalysis = {
            sessionId,
            imageAnalysis: analysisResult,
            patientInfo: {
                symptoms,
                history
            },
            recommendations: generateRecommendations(
                analysisResult.prediction.disease,
                analysisResult.prediction.confidence,
                symptoms
            ),
            timestamp: new Date().toISOString()
        };

        return NextResponse.json(combinedAnalysis);

    } catch (error) {
        console.error('Error in session-chat-xray:', error);
        return NextResponse.json(
            {
                error: 'Failed to process X-ray in session',
                details: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 500 }
        );
    }
}

function generateRecommendations(
    disease: string,
    confidence: number,
    symptoms?: string[]
) {
    const baseRecommendations: Record<string, string[]> = {
        'Normal': [
            'No immediate treatment required',
            'Continue regular health monitoring',
            'Maintain healthy lifestyle'
        ],
        'Pneumonia': [
            'Consult pulmonologist immediately',
            'Consider antibiotic therapy',
            'Monitor oxygen saturation',
            'Complete blood count and culture tests recommended'
        ],
        'Tuberculosis': [
            'URGENT: Infectious disease specialist consultation',
            'Isolation protocols must be followed',
            'Start TB medication regimen',
            'Contact tracing required'
        ],
        'COVID-19': [
            'PCR test for confirmation',
            'Self-isolation for 10-14 days',
            'Monitor oxygen levels daily',
            'Seek emergency care if breathing difficulty worsens'
        ],
        'Other_Abnormality': [
            'Specialist radiologist review needed',
            'Additional imaging may be required',
            'Follow-up in 2-4 weeks'
        ]
    };

    const recommendations = baseRecommendations[disease] || [];

    // Add confidence-based recommendations
    if (confidence < 0.7) {
        recommendations.push('Low confidence - recommend second opinion');
        recommendations.push('Consider additional diagnostic tests');
    }

    // Add symptom-based recommendations
    if (symptoms && symptoms.length > 0) {
        if (symptoms.some(s => s.toLowerCase().includes('fever'))) {
            recommendations.push('Monitor temperature regularly');
        }
        if (symptoms.some(s => s.toLowerCase().includes('cough'))) {
            recommendations.push('Cough suppressants may provide relief');
        }
    }

    return recommendations;
}