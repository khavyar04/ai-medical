"use client";

import React, { useState, useRef } from 'react';
import { Upload, AlertCircle, Activity, CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface FractureResult {
    success: boolean;
    label: string;
    probability_fracture: number;
    probability_normal: number;
    confidence: number;
    uncertainty_level: string;
    clinical_recommendation: string;
    gradcam_base64: string | null;
    timestamp: string;
    note?: string;
}

export default function FractureAnalysisPage() {
    const [image, setImage] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<FractureResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const testConnection = async () => {
        try {
            setConnectionStatus('testing');
            const response = await fetch('/api/analyze-fracture');
            const data = await response.json();

            if (data.fracture_service?.status === 'healthy') {
                setConnectionStatus('connected');
                setError(null);
            } else {
                setConnectionStatus('no-model');
                setError('Backend connected but model not loaded.');
            }
        } catch (err) {
            setConnectionStatus('failed');
            setError('Cannot connect to backend. Make sure Flask is running on port 5001');
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImage(file);
            setResult(null);
            setError(null);

            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const analyzeFracture = async () => {
        if (!image) return;

        setAnalyzing(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append('image', image);

            const response = await fetch('/api/analyze-fracture', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                const errorMsg = errorData.error || 'Analysis failed';
                const hint = errorData.hint ? `\n\n${errorData.hint}` : '';
                throw new Error(errorMsg + hint);
            }

            const data = await response.json();
            console.log('Received data:', data);

            // Handle the response format correctly
            const formattedResult: FractureResult = {
                success: data.success !== undefined ? data.success : true,
                label: data.label || 'Unknown',
                probability_fracture: Number(data.probability_fracture) || 0,
                probability_normal: Number(data.probability_normal) || 0,
                confidence: Number(data.confidence) || 0,
                uncertainty_level: data.uncertainty_level || 'uncertain',
                clinical_recommendation: data.clinical_recommendation || 'Consult a specialist',
                gradcam_base64: data.gradcam_base64 || null,
                timestamp: data.timestamp || new Date().toISOString(),
                note: data.note
            };

            setResult(formattedResult);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to analyze image';
            setError(errorMessage);
            console.error('Analysis error:', err);
        } finally {
            setAnalyzing(false);
        }
    };

    const getUncertaintyColor = (level: string) => {
        switch (level?.toLowerCase()) {
            case 'high': return 'bg-green-100 text-green-800 border-green-300';
            case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
            case 'low': return 'bg-orange-100 text-orange-800 border-orange-300';
            case 'uncertain': return 'bg-gray-100 text-gray-800 border-gray-300';
            default: return 'bg-gray-100 text-gray-800 border-gray-300';
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <Activity className="w-10 h-10 text-indigo-600" />
                        <h1 className="text-4xl font-bold text-gray-800">Fracture Detection</h1>
                    </div>
                    <p className="text-gray-600 text-lg">Upload an X-ray image to detect bone fractures using AI</p>

                    {/* Connection Test Button */}
                    <button
                        onClick={testConnection}
                        className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
                    >
                        {connectionStatus === 'testing' ? '⏳ Testing...' :
                            connectionStatus === 'connected' ? '✅ Backend Connected' :
                                connectionStatus === 'no-model' ? '⚠️ Model Not Loaded' :
                                    connectionStatus === 'failed' ? '❌ Connection Failed' :
                                        '🔌 Test Backend Connection'}
                    </button>
                </div>

                {/* Main Content */}
                <div className="grid md:grid-cols-2 gap-6">
                    {/* Upload Section */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Upload X-Ray</h2>

                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-3 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-all"
                        >
                            <Upload className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600 font-medium mb-2">Click to upload X-ray image</p>
                            <p className="text-sm text-gray-500">Supports: JPG, PNG, JPEG</p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                            />
                        </div>

                        {preview && (
                            <div className="mt-6">
                                <img
                                    src={preview}
                                    alt="X-ray preview"
                                    className="w-full rounded-lg shadow-md"
                                />
                                <button
                                    onClick={analyzeFracture}
                                    disabled={analyzing}
                                    className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors"
                                >
                                    {analyzing ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Analyzing...
                                        </>
                                    ) : (
                                        <>
                                            <Activity className="w-5 h-5" />
                                            Analyze for Fracture
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Results Section */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Analysis Results</h2>

                        {!result && !error && !analyzing && (
                            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                                <Activity className="w-16 h-16 mb-4" />
                                <p className="text-center">Upload and analyze an X-ray to see results</p>
                            </div>
                        )}

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                                <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                                <div>
                                    <h3 className="font-semibold text-red-800">Error</h3>
                                    <p className="text-red-700 text-sm mt-1 whitespace-pre-line">{error}</p>
                                </div>
                            </div>
                        )}

                        {analyzing && (
                            <div className="flex flex-col items-center justify-center h-64">
                                <Loader2 className="w-16 h-16 text-indigo-600 animate-spin mb-4" />
                                <p className="text-gray-600">Analyzing X-ray image...</p>
                            </div>
                        )}

                        {result && (
                            <div className="space-y-4">
                                {/* Note if present */}
                                {result.note && (
                                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                                        <strong>Note:</strong> {result.note}
                                    </div>
                                )}

                                {/* Fracture Status */}
                                <div className={`p-4 rounded-lg flex items-center gap-3 ${result.label === 'Fracture'
                                        ? 'bg-red-50 border border-red-200'
                                        : 'bg-green-50 border border-green-200'
                                    }`}>
                                    {result.label === 'Fracture' ? (
                                        <XCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
                                    ) : (
                                        <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
                                    )}
                                    <div>
                                        <h3 className={`font-bold text-lg ${result.label === 'Fracture' ? 'text-red-800' : 'text-green-800'
                                            }`}>
                                            {result.label === 'Fracture' ? 'Fracture Detected' : 'No Fracture Detected'}
                                        </h3>
                                        <p className={`text-sm ${result.label === 'Fracture' ? 'text-red-700' : 'text-green-700'
                                            }`}>
                                            Confidence: {(result.confidence * 100).toFixed(1)}%
                                        </p>
                                    </div>
                                </div>

                                {/* Prediction Probabilities */}
                                <div className="bg-gray-50 p-4 rounded-lg space-y-3">
                                    <h4 className="font-semibold text-gray-800 mb-2">Detailed Probabilities</h4>

                                    <div>
                                        <div className="flex justify-between mb-1 text-sm">
                                            <span className="font-medium text-gray-700">Fracture</span>
                                            <span className="font-bold text-red-600">
                                                {(result.probability_fracture * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div
                                                className="bg-red-500 h-2 rounded-full transition-all duration-500"
                                                style={{ width: `${result.probability_fracture * 100}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between mb-1 text-sm">
                                            <span className="font-medium text-gray-700">Normal</span>
                                            <span className="font-bold text-green-600">
                                                {(result.probability_normal * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div
                                                className="bg-green-500 h-2 rounded-full transition-all duration-500"
                                                style={{ width: `${result.probability_normal * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Confidence Level */}
                                <div className={`p-3 rounded-lg border ${getUncertaintyColor(result.uncertainty_level)}`}>
                                    <h4 className="font-semibold mb-1">Confidence Level</h4>
                                    <p className="text-sm font-medium">{result.uncertainty_level.toUpperCase()}</p>
                                </div>

                                {/* Clinical Recommendation */}
                                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                    <h4 className="font-semibold text-blue-800 mb-2">Clinical Recommendation</h4>
                                    <p className="text-blue-700 text-sm">{result.clinical_recommendation}</p>
                                </div>

                                {/* Grad-CAM Heatmap */}
                                {result.gradcam_base64 && (
                                    <div className="bg-white border-2 border-gray-200 rounded-lg p-4">
                                        <h4 className="font-semibold text-gray-800 mb-3">AI Focus Area (Grad-CAM++)</h4>
                                        <img
                                            src={`data:image/png;base64,${result.gradcam_base64}`}
                                            alt="Grad-CAM Heatmap"
                                            className="w-full rounded-lg shadow-md"
                                        />
                                        <p className="text-xs text-gray-600 mt-2">
                                            Red/yellow areas indicate regions the AI focused on during analysis.
                                        </p>
                                    </div>
                                )}

                                {/* Disclaimer */}
                                <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 text-xs text-yellow-800">
                                    ⚠️ This is an AI-assisted analysis. Always consult with a qualified medical professional for diagnosis and treatment.
                                </div>

                                {/* Timestamp */}
                                <p className="text-xs text-gray-500 text-center">
                                    Analysis completed at {new Date(result.timestamp).toLocaleString()}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}