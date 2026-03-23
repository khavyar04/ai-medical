"use client";

import { useState } from "react";
import {
    Upload,
    Loader2,
    AlertCircle,
    CheckCircle,
    FileImage,
} from "lucide-react";

interface AnalysisResult {
    success: boolean;
    prediction: {
        disease: string;
        confidence: number;
        severity: string;
    };
    findings: string[];
    all_predictions: Record<string, number>;
    timestamp: string;
}

export default function XrayAnalysis() {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            setResult(null);
            setError(null);

            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAnalyze = async () => {
        if (!selectedFile) return;

        setLoading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("file", selectedFile);

            // 🔥 FIXED: Send request directly to Flask backend
            const response = await fetch(
                "http://127.0.0.1:5000/api/analyze-image",
                {
                    method: "POST",
                    body: formData,
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Analysis failed");
            }

            setResult(data);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : "Failed to analyze image";
            setError(msg);
            console.error("Analysis error:", err);
        } finally {
            setLoading(false);
        }
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case "low":
                return "text-green-600 bg-green-50";
            case "medium":
                return "text-yellow-600 bg-yellow-50";
            case "high":
                return "text-red-600 bg-red-50";
            case "uncertain":
                return "text-gray-600 bg-gray-50";
            default:
                return "text-gray-600 bg-gray-50";
        }
    };

    const formatConfidence = (confidence: number) => {
        return `${(confidence * 100).toFixed(1)}%`;
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-lg p-8">
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                    Medical Image Analysis
                </h2>
                <p className="text-gray-600 mb-6">
                    Upload a chest X-ray image for AI-powered disease detection
                </p>

                {/* Upload Area */}
                <div className="mb-6">
                    <label className="block mb-2 text-sm font-medium text-gray-700">
                        Upload X-ray Image
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileSelect}
                            className="hidden"
                            id="file-upload"
                        />
                        <label
                            htmlFor="file-upload"
                            className="cursor-pointer flex flex-col items-center"
                        >
                            {preview ? (
                                <div className="mb-4">
                                    <img
                                        src={preview}
                                        alt="Preview"
                                        className="max-h-64 rounded-lg shadow-md"
                                    />
                                </div>
                            ) : (
                                <FileImage className="w-16 h-16 text-gray-400 mb-4" />
                            )}
                            <span className="text-blue-600 font-medium">
                                Click to upload
                            </span>
                            <span className="text-gray-500 text-sm mt-1">
                                PNG, JPG, JPEG up to 10MB
                            </span>
                        </label>
                    </div>
                </div>

                {/* Analyze Button */}
                {selectedFile && (
                    <button
                        onClick={handleAnalyze}
                        disabled={loading}
                        className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Analyzing...
                            </>
                        ) : (
                            <>
                                <Upload className="w-5 h-5" />
                                Analyze Image
                            </>
                        )}
                    </button>
                )}

                {/* Error */}
                {error && (
                    <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-red-800">Analysis Error</h3>
                            <p className="text-red-600 text-sm mt-1 whitespace-pre-line">
                                {error}
                            </p>
                        </div>
                    </div>
                )}

                {/* Results */}
                {result && result.success && (
                    <div className="mt-6 space-y-6">
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-gray-800">
                                        {result.prediction.disease}
                                    </h3>
                                    <p className="text-gray-600 mt-1">
                                        Confidence:{" "}
                                        {formatConfidence(result.prediction.confidence)}
                                    </p>
                                </div>
                                <span
                                    className={`px-4 py-2 rounded-full text-sm font-medium ${getSeverityColor(
                                        result.prediction.severity
                                    )}`}
                                >
                                    {result.prediction.severity.toUpperCase()}
                                </span>
                            </div>

                            <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                                <div
                                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                    style={{
                                        width: `${result.prediction.confidence * 100}%`,
                                    }}
                                />
                            </div>

                            <div className="space-y-2">
                                <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                    Clinical Findings
                                </h4>
                                <ul className="space-y-1">
                                    {result.findings.map((finding, idx) => (
                                        <li key={idx} className="text-gray-700 text-sm pl-7">
                                            • {finding}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg border border-gray-200 p-6">
                            <h4 className="font-semibold text-gray-800 mb-4">
                                Detailed Analysis
                            </h4>
                            <div className="space-y-3">
                                {Object.entries(result.all_predictions).map(
                                    ([disease, confidence]) => (
                                        <div key={disease} className="flex items-center gap-3">
                                            <div className="flex-1">
                                                <div className="flex justify-between mb-1">
                                                    <span className="text-sm font-medium text-gray-700">
                                                        {disease}
                                                    </span>
                                                    <span className="text-sm text-gray-600">
                                                        {formatConfidence(confidence as number)}
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-2">
                                                    <div
                                                        className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                                                        style={{
                                                            width: `${(confidence as number) * 100}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        </div>

                        <p className="text-xs text-gray-500 text-center">
                            Analysis completed at{" "}
                            {new Date(result.timestamp).toLocaleString()}
                        </p>
                    </div>
                )}
            </div>

            <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                    <strong>⚠️ Medical Disclaimer:</strong> This AI analysis is for
                    educational and research purposes only. It should not be used as a
                    substitute for professional medical advice, diagnosis, or treatment.
                    Always consult with a qualified healthcare provider for medical
                    concerns.
                </p>
            </div>
        </div>
    );
}
