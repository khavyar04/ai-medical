"use client";

import React, { useState } from 'react';

export default function DocumentParserPage() {
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');
    const [ocrMethod, setOcrMethod] = useState<'both' | 'tesseract' | 'trocr'>('both');

    // Check server status on mount
    React.useEffect(() => {
        checkServerStatus();
    }, []);

    const checkServerStatus = async () => {
        try {
            const response = await fetch('http://127.0.0.1:5010/health', {
                method: 'GET',
            });

            if (response.ok) {
                setServerStatus('online');
                console.log('✅ Server is online');
            } else {
                setServerStatus('offline');
                console.log('❌ Server returned error:', response.status);
            }
        } catch (err) {
            setServerStatus('offline');
            console.error('❌ Cannot connect to server:', err);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            setError(null);
            setResults(null);

            const reader = new FileReader();
            reader.onload = (e) => {
                setPreview(e.target?.result as string);
            };
            reader.readAsDataURL(selectedFile);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            setFile(droppedFile);
            setError(null);
            setResults(null);

            const reader = new FileReader();
            reader.onload = (e) => {
                setPreview(e.target?.result as string);
            };
            reader.readAsDataURL(droppedFile);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const parseDocument = async () => {
        if (!file) {
            setError('Please select a file first');
            return;
        }

        // Check server status first
        if (serverStatus === 'offline') {
            setError('Server is offline. Please start the Flask server on port 5010');
            return;
        }

        setLoading(true);
        setError(null);
        setResults(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('method', ocrMethod);

        try {
            console.log('📤 Sending request...');
            console.log('File:', file.name, file.size, 'bytes');
            console.log('OCR Method:', ocrMethod);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout for TrOCR

            const response = await fetch('http://127.0.0.1:5010/api/parse-document', {
                method: 'POST',
                body: formData,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            console.log('📥 Response status:', response.status);
            console.log('Response headers:', Object.fromEntries(response.headers.entries()));

            if (!response.ok) {
                const errorText = await response.text();
                console.error('❌ Server error response:', errorText);

                try {
                    const errorJson = JSON.parse(errorText);
                    throw new Error(errorJson.error || errorJson.detail || `Server error: ${response.status}`);
                } catch {
                    throw new Error(`Server error: ${response.status} - ${errorText.substring(0, 100)}`);
                }
            }

            const data = await response.json();
            console.log('📊 Response data:', data);

            if (data.success) {
                console.log('✅ Success! Setting results...');
                setResults(data.data);
                setServerStatus('online');
            } else {
                throw new Error(data.error || 'Unknown error occurred');
            }
        } catch (err: any) {
            console.error('❌ Error details:', err);

            if (err.name === 'AbortError') {
                setError('Request timed out. The server might be processing a large file or downloading the TrOCR model.');
            } else if (err.message.includes('fetch')) {
                setError('Cannot connect to server. Make sure Flask is running on http://127.0.0.1:5010');
                setServerStatus('offline');
            } else {
                setError(err.message || 'Failed to parse document');
            }
        } finally {
            setLoading(false);
        }
    };

    const clearFile = () => {
        setFile(null);
        setPreview(null);
        setResults(null);
        setError(null);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <svg className="w-12 h-12 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">
                        Medical Document Parser
                    </h1>
                    <p className="text-gray-600">
                        Extract text from medical prescriptions and lab reports using AI-powered OCR
                    </p>
                </div>

                {/* Server Status Banner */}
                <div className="mb-6">
                    {serverStatus === 'checking' && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-2">
                            <svg className="w-4 h-4 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span className="text-sm text-blue-800">Checking server status...</span>
                        </div>
                    )}
                    {serverStatus === 'online' && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                            <span className="text-sm text-green-800">Server connected • http://127.0.0.1:5010</span>
                        </div>
                    )}
                    {serverStatus === 'offline' && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <div className="flex items-start gap-2">
                                <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div>
                                    <p className="text-sm font-semibold text-red-800 mb-1">Server Offline</p>
                                    <p className="text-xs text-red-700">
                                        Start the Flask server: <code className="bg-red-100 px-1 py-0.5 rounded">python app_document_parser.py</code>
                                    </p>
                                    <button
                                        onClick={checkServerStatus}
                                        className="mt-2 text-xs text-red-700 underline hover:text-red-900"
                                    >
                                        Retry connection
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Upload Section */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            Upload Document
                        </h2>

                        {/* OCR Method Selection */}
                        <div className="mb-4">
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                OCR Method
                            </label>
                            <select
                                value={ocrMethod}
                                onChange={(e) => setOcrMethod(e.target.value as any)}
                                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="both">🔥 Both (Tesseract + TrOCR) - Best Results</option>
                                <option value="tesseract">⚡ Tesseract Only - Faster</option>
                                <option value="trocr">🤖 TrOCR Only - Better for Handwriting</option>
                            </select>
                            <p className="text-xs text-gray-500 mt-1">
                                {ocrMethod === 'both' && '✨ Combines traditional and AI-powered OCR for maximum accuracy'}
                                {ocrMethod === 'tesseract' && '⚡ Fast traditional OCR, best for printed text'}
                                {ocrMethod === 'trocr' && '🤖 AI transformer model, excellent for handwritten text'}
                            </p>
                        </div>

                        {!preview ? (
                            <div
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-indigo-500 transition-colors cursor-pointer"
                            >
                                <input
                                    type="file"
                                    id="file-upload"
                                    className="hidden"
                                    accept="image/*,.pdf"
                                    onChange={handleFileChange}
                                />
                                <label htmlFor="file-upload" className="cursor-pointer">
                                    <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    <p className="text-lg text-gray-600 mb-2">
                                        Drop your file here or click to browse
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        Supports: JPG, PNG, PDF
                                    </p>
                                </label>
                            </div>
                        ) : (
                            <div className="relative">
                                <img
                                    src={preview}
                                    alt="Preview"
                                    className="w-full h-auto rounded-lg border-2 border-gray-200 max-h-96 object-contain bg-gray-50"
                                />
                                <button
                                    onClick={clearFile}
                                    className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                                <div className="mt-4 text-sm text-gray-600 bg-gray-50 p-3 rounded">
                                    <p><strong>Filename:</strong> {file?.name}</p>
                                    <p><strong>Size:</strong> {file ? (file.size / 1024).toFixed(2) : 0} KB</p>
                                </div>
                            </div>
                        )}

                        {file && (
                            <button
                                onClick={parseDocument}
                                disabled={loading || serverStatus === 'offline'}
                                className="w-full mt-6 bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold"
                            >
                                {loading ? (
                                    <>
                                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        Parse Document
                                    </>
                                )}
                            </button>
                        )}

                        {error && (
                            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                                <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div className="text-sm text-red-800">
                                    <p className="font-semibold mb-1">Error</p>
                                    <p>{error}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Results Section */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                            </svg>
                            Extraction Results
                        </h2>

                        {!results && !loading && (
                            <div className="text-center py-12 text-gray-400">
                                <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <p>Upload and parse a document to see results</p>
                            </div>
                        )}

                        {loading && (
                            <div className="text-center py-12">
                                <svg className="w-12 h-12 mx-auto text-indigo-600 animate-spin mb-4" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <p className="text-gray-600 font-semibold">Processing document...</p>
                                <p className="text-sm text-gray-500 mt-2">
                                    {ocrMethod === 'trocr' && 'Running TrOCR AI model (first use may take longer)'}
                                    {ocrMethod === 'tesseract' && 'Running OCR analysis with multiple preprocessing methods'}
                                    {ocrMethod === 'both' && 'Running combined Tesseract + TrOCR analysis'}
                                </p>
                            </div>
                        )}

                        {results && (
                            <div className="space-y-4">
                                {/* Summary Cards: only Lines */}
                                <div className="grid grid-cols-1 gap-3">
                                    <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3">
                                        <p className="text-xs text-indigo-600 font-semibold mb-1">Lines</p>
                                        <p className="text-sm font-bold text-indigo-800">
                                            {results.total_lines || 0}
                                        </p>
                                    </div>
                                </div>

                                {/* Methods Used Badge */}
                                {results.methods_used && results.methods_used.length > 0 && (
                                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                                        <p className="text-xs text-purple-600 font-semibold mb-1">
                                            Methods Used
                                        </p>
                                        <div className="flex gap-2 flex-wrap">
                                            {results.methods_used.map((method: string, idx: number) => (
                                                <span key={idx} className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded font-semibold">
                                                    {method === 'trocr' && '🤖 TrOCR'}
                                                    {method === 'tesseract' && '⚡ Tesseract'}
                                                    {method === 'combined' && '🔥 Combined'}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {results.patient_name && (
                                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                                        <p className="text-xs text-purple-600 font-semibold mb-1">
                                            Patient Name
                                        </p>
                                        <p className="text-lg font-bold text-purple-800">
                                            {results.patient_name}
                                        </p>
                                    </div>
                                )}

                                {/* Extracted Text */}
                                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                    <div className="flex items-center gap-2 mb-3">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <h3 className="font-semibold text-gray-800">
                                            Extracted Text
                                        </h3>
                                    </div>

                                    {results.extracted_text && results.extracted_text.trim() ? (
                                        <div className="bg-white border border-gray-200 rounded p-4 max-h-96 overflow-y-auto">
                                            <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
                                                {results.extracted_text}
                                            </pre>
                                        </div>
                                    ) : (
                                        <div className="bg-yellow-50 border border-yellow-200 rounded p-4">
                                            <div className="flex items-start gap-2">
                                                <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                </svg>
                                                <div>
                                                    <p className="text-sm font-semibold text-yellow-800 mb-1">
                                                        No text detected
                                                    </p>
                                                    <p className="text-xs text-yellow-700">
                                                        Try uploading a clearer, higher-resolution image with better lighting and contrast.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Medical Analysis Section */}
                                {results.medical_analysis && (
                                    <div className="border border-gray-200 rounded-lg p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
                                        <div className="flex items-center gap-2 mb-4">
                                            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                            </svg>
                                            <h3 className="font-bold text-gray-800 text-lg">
                                                Medical Analysis
                                            </h3>
                                        </div>

                                        {/* Severity Badge */}
                                        <div className="mb-4">
                                            {results.medical_analysis.severity === 'urgent' && (
                                                <div className="bg-red-100 border-2 border-red-300 rounded-lg p-3 flex items-center gap-2">
                                                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span className="font-bold text-red-800">URGENT - Requires Immediate Attention</span>
                                                </div>
                                            )}
                                            {results.medical_analysis.severity === 'requires_monitoring' && (
                                                <div className="bg-yellow-100 border-2 border-yellow-300 rounded-lg p-3 flex items-center gap-2">
                                                    <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                    </svg>
                                                    <span className="font-bold text-yellow-800">Requires Monitoring</span>
                                                </div>
                                            )}
                                            {results.medical_analysis.severity === 'normal' && (
                                                <div className="bg-green-100 border-2 border-green-300 rounded-lg p-3 flex items-center gap-2">
                                                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span className="font-bold text-green-800">Results Appear Normal</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Conditions Detected */}
                                        {results.medical_analysis.conditions_detected && results.medical_analysis.conditions_detected.length > 0 && (
                                            <div className="mb-4 bg-white rounded-lg p-3 border border-indigo-200">
                                                <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                                    🩺 Conditions Detected
                                                </h4>
                                                <div className="space-y-2">
                                                    {results.medical_analysis.conditions_detected.map((condition: any, idx: number) => (
                                                        <div key={idx} className="flex items-center justify-between bg-indigo-50 p-2 rounded">
                                                            <span className="font-medium text-indigo-900">{condition.condition}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Abnormal Values */}
                                        {results.medical_analysis.abnormal_values && results.medical_analysis.abnormal_values.length > 0 && (
                                            <div className="mb-4 bg-white rounded-lg p-3 border border-red-200">
                                                <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                                    📊 Abnormal Lab Values
                                                </h4>
                                                <div className="space-y-2">
                                                    {results.medical_analysis.abnormal_values.map((value: any, idx: number) => (
                                                        <div key={idx} className="bg-red-50 p-3 rounded border border-red-200">
                                                            <div className="flex justify-between items-start mb-1">
                                                                <span className="font-bold text-red-900">{value.test}</span>
                                                                <span className={`text-xs px-2 py-1 rounded font-semibold ${value.status.includes('critically')
                                                                        ? 'bg-red-600 text-white'
                                                                        : 'bg-red-200 text-red-800'
                                                                    }`}>
                                                                    {value.status.toUpperCase()}
                                                                </span>
                                                            </div>
                                                            <div className="text-sm text-gray-700">
                                                                <span className="font-semibold">Value:</span> {value.value} {value.unit}
                                                            </div>
                                                            <div className="text-xs text-gray-600">
                                                                Normal Range: {value.normal_range} {value.unit}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Medications Found */}
                                        {results.medical_analysis.medications_found && results.medical_analysis.medications_found.length > 0 && (
                                            <div className="mb-4 bg-white rounded-lg p-3 border border-purple-200">
                                                <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                                    💊 Medications Found
                                                </h4>
                                                <div className="space-y-2">
                                                    {results.medical_analysis.medications_found.map((med: any, idx: number) => (
                                                        <div key={idx} className="flex items-center justify-between bg-purple-50 p-2 rounded">
                                                            <span className="font-medium text-purple-900">{med.medication}</span>
                                                            <span className="text-xs text-purple-700">{med.purpose}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Recommendations */}
                                        {results.medical_analysis.recommendations && results.medical_analysis.recommendations.length > 0 && (
                                            <div className="bg-white rounded-lg p-3 border border-green-200">
                                                <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                                    💡 Recommendations
                                                </h4>
                                                <ul className="space-y-2">
                                                    {results.medical_analysis.recommendations.map((rec: string, idx: number) => (
                                                        <li key={idx} className="text-sm text-gray-700 bg-green-50 p-2 rounded flex items-start gap-2">
                                                            <span className="flex-shrink-0 mt-0.5">•</span>
                                                            <span>{rec}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {/* Disclaimer */}
                                        <div className="mt-4 bg-gray-100 border border-gray-300 rounded p-3">
                                            <p className="text-xs text-gray-600 italic">
                                                ⚠️ <strong>Medical Disclaimer:</strong> This analysis is for informational purposes only and should not replace professional medical advice.
                                                Always consult with a qualified healthcare provider for diagnosis and treatment decisions.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Page Details */}
                                {results.pages && results.pages.length > 0 && results.pages[0].ocr_lines && results.pages[0].ocr_lines.length > 0 && (
                                    <div className="border border-gray-200 rounded-lg p-4">
                                        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                            </svg>
                                            Detailed Results
                                        </h3>
                                        {results.pages.map((page: any, idx: number) => (
                                            <div key={idx} className="mb-4 last:mb-0 border-b border-gray-100 pb-4 last:border-0">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-sm font-semibold text-gray-700">
                                                        📄 Page {page.page_index + 1}
                                                    </span>
                                                    <div className="flex gap-2">
                                                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                                            {page.text_regions_found || 0} regions
                                                        </span>
                                                    </div>
                                                </div>
                                                {page.ocr_lines && page.ocr_lines.length > 0 && (
                                                    <div className="space-y-1 max-h-64 overflow-y-auto">
                                                        {page.ocr_lines.map((line: any, lineIdx: number) => (
                                                            <div key={lineIdx} className="text-sm bg-gray-50 p-2 rounded hover:bg-gray-100 transition-colors">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-gray-700 flex-1 font-mono text-xs">
                                                                        {line.text}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
