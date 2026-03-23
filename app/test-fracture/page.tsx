"use client";

import { useState } from 'react';

export default function TestFracture() {
    const [result, setResult] = useState<string>('Not tested yet');

    const testConnection = async () => {
        setResult('Testing...');

        try {
            // Test 1: Health check
            const healthResponse = await fetch('/api/analyze-fracture');
            const healthData = await healthResponse.json();

            setResult(JSON.stringify(healthData, null, 2));
        } catch (error) {
            setResult(`Error: ${error instanceof Error ? error.message : 'Unknown'}`);
        }
    };

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-4">Fracture Detection Connection Test</h1>

            <button
                onClick={testConnection}
                className="bg-blue-600 text-white px-4 py-2 rounded mb-4"
            >
                Test Connection
            </button>

            <div className="bg-gray-100 p-4 rounded">
                <h2 className="font-semibold mb-2">Result:</h2>
                <pre className="text-sm overflow-auto">{result}</pre>
            </div>

            <div className="mt-4 space-y-2 text-sm">
                <p><strong>Flask URL should be:</strong> http://localhost:5001</p>
                <p><strong>Test Flask directly:</strong> <a href="http://localhost:5001/api/health" target="_blank" className="text-blue-600 underline">http://localhost:5001/api/health</a></p>
            </div>
        </div>
    );
}
