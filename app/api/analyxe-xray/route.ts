import { NextRequest, NextResponse } from "next/server";
import FormData from "form-data";

const FLASK_API_URL =
    process.env.FLASK_API_URL || "http://127.0.0.1:5000";

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json(
                { error: "No file provided" },
                { status: 400 }
            );
        }

        // Convert File → Buffer (CRITICAL FIX)
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Create backend form-data (Node.js version)
        const flaskData = new FormData();
        flaskData.append("file", buffer, {
            filename: file.name,
            contentType: file.type,
        });

        // Send to Flask
        const flaskResponse = await fetch(
            `${FLASK_API_URL}/api/analyze-image`,
            {
                method: "POST",
                body: flaskData as any,
                headers: flaskData.getHeaders(), // IMPORTANT
            }
        );

        const text = await flaskResponse.text();

        let data;
        try {
            data = JSON.parse(text);
        } catch {
            return NextResponse.json(
                {
                    error: "Flask returned invalid JSON",
                    details: text.slice(0, 300),
                },
                { status: 500 }
            );
        }

        if (!flaskResponse.ok) {
            return NextResponse.json(
                { error: data.error || "Analysis failed" },
                { status: flaskResponse.status }
            );
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Analyze-Xray API Error:", error);
        return NextResponse.json(
            {
                error: "Server Error",
                details: error.message,
            },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        const response = await fetch(`${FLASK_API_URL}/api/health`);
        const data = await response.json();

        return NextResponse.json({
            nextjs: "healthy",
            flask: data,
        });
    } catch {
        return NextResponse.json(
            {
                nextjs: "healthy",
                flask: "unavailable",
                error: "Flask not reachable",
            },
            { status: 503 }
        );
    }
}
