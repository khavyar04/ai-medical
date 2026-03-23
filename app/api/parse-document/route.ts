import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        message: 'API route is working!',
        timestamp: new Date().toISOString()
    });
}

export async function POST(request: NextRequest) {
    try {
        console.log('📄 API route called');

        const formData = await request.formData();
        const file = formData.get('file');

        if (!file || !(file instanceof File)) {
            return NextResponse.json(
                { success: false, error: 'No file uploaded' },
                { status: 400 }
            );
        }

        console.log(`📎 File: ${file.name} (${file.size} bytes)`);

        const fileBlob = new Blob([await file.arrayBuffer()], { type: file.type });
        const backendFormData = new FormData();
        backendFormData.append('file', fileBlob, file.name);

        const backendUrl = 'http://127.0.0.1:5010/api/parse-document';
        console.log('🔄 Forwarding to Flask...');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        const response = await fetch(backendUrl, {
            method: 'POST',
            body: backendFormData,
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const contentType = response.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
            const text = await response.text();
            console.error('❌ Backend returned non-JSON');

            return NextResponse.json(
                {
                    success: false,
                    error: 'Backend returned invalid response',
                    detail: `Expected JSON but got ${contentType}`
                },
                { status: 502 }
            );
        }

        const data = await response.json();
        console.log(data.success ? '✅ Success' : '⚠️ Error');

        return NextResponse.json(data, { status: response.status });

    } catch (error: any) {
        console.error('❌ Error:', error.message);

        if (error.name === 'AbortError') {
            return NextResponse.json(
                { success: false, error: 'Request timeout' },
                { status: 408 }
            );
        }

        if (error.cause?.code === 'ECONNREFUSED') {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Cannot connect to backend',
                    detail: 'Flask server not running on port 5010'
                },
                { status: 503 }
            );
        }

        return NextResponse.json(
            {
                success: false,
                error: 'Internal server error',
                detail: error.message
            },
            { status: 500 }
        );
    }
}