"use client";

import { useState } from 'react';
import { Upload, Loader2, AlertCircle, CheckCircle, FileImage, Bone } from 'lucide-react';
import Image from 'next/image';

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

export default function FractureAnalysis() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FractureResult | null>(null);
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
      formData.append('image', selectedFile);

      const response = await fetch('/api/analyze-fracture', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error || 'Analysis failed';
        const hint = data.hint ? `\n\n${data.hint}` : '';
        throw new Error(errorMsg + hint);
      }

      setResult(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to analyze image';
      setError(errorMessage);
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getUncertaintyColor = (level: string) => {
    switch (level) {
      case 'high': return 'bg-green-100 text-green-800 border-green-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'uncertain': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getLabelColor = (label: string) => {
    return label === 'Fracture' 
      ? 'bg-red-100 text-red-800 border-red-300' 
      : 'bg-green-100 text-green-800 border-green-300';
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center gap-3 mb-6">
          <Bone className="w-8 h-8 text-blue-600" />
          <div>
            <h2 className="text-3xl font-bold text-gray-800">Fracture Detection</h2>
            <p className="text-gray-600">AI-powered bone fracture analysis</p>
          </div>
        </div>

        {/* Upload Area */}
        <div className="mb-6">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Upload Bone X-ray Image
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              id="fracture-upload"
            />
            <label
              htmlFor="fracture-upload"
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
                <Bone className="w-16 h-16 text-gray-400 mb-4" />
              )}
              <span className="text-blue-600 font-medium">
                Click to upload bone X-ray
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
                Analyze for Fracture
              </>
            )}
          </button>
        )}

        {/* Error Display */}
        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-800">Analysis Error</h3>
              <p className="text-red-600 text-sm mt-1 whitespace-pre-line">{error}</p>
            </div>
          </div>
        )}

        {/* Results Display */}
        {result && result.success && (
          <div className="mt-6 space-y-6">
            {/* Mock Data Warning */}
            {result.note && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> {result.note}
                </p>
              </div>
            )}

            {/* Main Results Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Diagnosis */}
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                  <h3 className="text-lg font-semibold mb-4">Diagnosis</h3>
                  
                  <div className={`inline-block px-4 py-2 rounded-full border-2 mb-4 ${getLabelColor(result.label)}`}>
                    <span className="font-bold text-xl">{result.label}</span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Fracture Probability</span>
                        <span className="text-sm font-bold text-red-600">
                          {(result.probability_fracture * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-red-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${result.probability_fracture * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Normal Probability</span>
                        <span className="text-sm font-bold text-green-600">
                          {(result.probability_normal * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-green-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${result.probability_normal * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`mt-4 px-3 py-2 rounded-lg border ${getUncertaintyColor(result.uncertainty_level)}`}>
                    <span className="text-xs font-medium">
                      Confidence: {result.uncertainty_level.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Clinical Recommendation */}
                <div className="bg-white border-2 border-blue-200 rounded-lg p-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                    <div>
                      <h4 className="font-semibold text-gray-800 mb-2">
                        Clinical Recommendation
                      </h4>
                      <p className="text-gray-700">{result.clinical_recommendation}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Grad-CAM Heatmap */}
              {result.gradcam_base64 && (
                <div className="bg-white border-2 border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">AI Focus Area (Grad-CAM++)</h3>
                  <img
                    src={`data:image/png;base64,${result.gradcam_base64}`}
                    alt="Grad-CAM Heatmap"
                    className="w-full rounded-lg shadow-md"
                  />
                  <p className="text-xs text-gray-600 mt-3">
                    The heatmap shows where the AI model focused its attention during analysis. 
                    Red/yellow areas indicate regions of high interest for the diagnosis.
                  </p>
                </div>
              )}
            </div>

            {/* Timestamp */}
            <p className="text-xs text-gray-500 text-center">
              Analysis completed at {new Date(result.timestamp).toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* Disclaimer */}
      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-sm text-yellow-800">
          <strong>Medical Disclaimer:</strong> This AI analysis is for educational and informational purposes only. 
          It should not be used as a substitute for professional medical advice, diagnosis, or treatment. 
          Always consult with a qualified healthcare provider for medical decisions. The AI model may produce 
          false positives or false negatives. Clinical correlation and radiologist review are essential.
        </p>
      </div>

      {/* Additional Information */}
      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 mb-2">How it works:</h4>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Upload a bone X-ray image (preferably clear, high-quality images)</li>
          <li>The AI model analyzes the image for potential fractures</li>
          <li>Results include probability scores and confidence levels</li>
          <li>Grad-CAM++ visualization shows areas the AI focused on</li>
          <li>Clinical recommendations are provided based on the analysis</li>
        </ul>
      </div>
    </div>
  );
}