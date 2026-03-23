"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import { Button } from "@/components/ui/button";
import Image from "next/image";

interface MedicalReport {
    reportId: string;
    generatedAt: string;
    consultationDetails: {
        sessionId: string;
        consultationType: string;
        consultationDate: string;
        doctor: {
            name: string;
            specialization: string;
            age?: number;
            gender?: string;
        };
    };
    patientInformation: {
        name: string;
        email: string;
        gender: string;
        initialSymptoms: string;
    };
    consultation: {
        chiefComplaints: string[];
        diagnosis: string;
        prescriptions: Array<{ medicine: string }>;
        recommendations: string[];
        followUpInstructions: string;
    };
    conversationTranscript: Array<{
        messageNumber: number;
        role: string;
        timestamp: string | null;
        content: string;
    }>;
    summary: {
        totalMessages: number;
        symptomsDiscussed: number;
        prescriptionCount: number;
        hasFollowUp: boolean;
    };
    disclaimer: string;
}

const ReportPage = () => {
    const params = useParams();
    const router = useRouter();
    const sessionId = params?.session_id as string;

    const [report, setReport] = useState<MedicalReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (sessionId) {
            fetchReport();
        }
    }, [sessionId]);

    const fetchReport = async () => {
        try {
            setLoading(true);
            const response = await axios.get(`/api/report?sessionId=${sessionId}`);

            if (response.data.success) {
                setReport(response.data.report);
            } else {
                setError("Report not found");
            }
        } catch (err: any) {
            console.error("Error fetching report:", err);
            setError(err.response?.data?.error || "Failed to load report");
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        if (!report) return;

        const reportText = JSON.stringify(report, null, 2);
        const blob = new Blob([reportText], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `medical-report-${sessionId}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading report...</p>
                </div>
            </div>
        );
    }

    if (error || !report) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="text-red-500 text-xl mb-4">⚠️ {error || "Report not found"}</div>
                    <Button onClick={() => router.push("/dashboard")}>
                        Back to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-5xl mx-auto">
                {/* Action Buttons - Hidden when printing */}
                <div className="mb-6 flex gap-4 print:hidden">
                    <Button
                        variant="outline"
                        onClick={() => router.push(`/dashboard/medical-agent/session/${sessionId}`)}
                    >
                        ← Back to Session
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handlePrint}
                    >
                        🖨️ Print Report
                    </Button>
                    <Button
                        variant="outline"
                        onClick={handleDownload}
                    >
                        💾 Download JSON
                    </Button>
                </div>

                {/* Report Container */}
                <div className="bg-white rounded-xl shadow-lg p-8">
                    {/* Header */}
                    <div className="border-b-2 border-gray-200 pb-6 mb-6">
                        <h1 className="text-3xl font-bold text-center mb-2">MEDICAL CONSULTATION REPORT</h1>
                        <p className="text-center text-gray-600">Report ID: {report.reportId}</p>
                        <p className="text-center text-sm text-gray-500">
                            Generated: {new Date(report.generatedAt).toLocaleString()}
                        </p>
                    </div>

                    {/* Consultation Details */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold mb-4 text-blue-600">Consultation Details</h2>
                        <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                            <div>
                                <p className="text-sm text-gray-600">Session ID</p>
                                <p className="font-medium">{report.consultationDetails.sessionId}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Consultation Type</p>
                                <p className="font-medium">{report.consultationDetails.consultationType}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Date & Time</p>
                                <p className="font-medium">{report.consultationDetails.consultationDate}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Attending Doctor</p>
                                <p className="font-medium">{report.consultationDetails.doctor.name}</p>
                                <p className="text-sm text-gray-500">{report.consultationDetails.doctor.specialization}</p>
                            </div>
                        </div>
                    </div>

                    {/* Patient Information */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold mb-4 text-blue-600">Patient Information</h2>
                        <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <p className="text-sm text-gray-600">Name</p>
                                    <p className="font-medium">{report.patientInformation.name}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Gender</p>
                                    <p className="font-medium">{report.patientInformation.gender}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Initial Symptoms</p>
                                <p className="font-medium">{report.patientInformation.initialSymptoms}</p>
                            </div>
                        </div>
                    </div>

                    {/* Medical Consultation */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold mb-4 text-blue-600">Medical Consultation</h2>

                        {/* Chief Complaints */}
                        <div className="mb-6">
                            <h3 className="font-semibold mb-2">Chief Complaints</h3>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                {report.consultation.chiefComplaints.length > 0 ? (
                                    <ul className="list-disc list-inside space-y-1">
                                        {report.consultation.chiefComplaints.map((complaint, index) => (
                                            <li key={index} className="text-gray-700">{complaint}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-gray-500">No specific complaints recorded</p>
                                )}
                            </div>
                        </div>

                        {/* Diagnosis */}
                        <div className="mb-6">
                            <h3 className="font-semibold mb-2">Diagnosis</h3>
                            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                                <p className="text-gray-800">{report.consultation.diagnosis}</p>
                            </div>
                        </div>

                        {/* Prescriptions */}
                        <div className="mb-6">
                            <h3 className="font-semibold mb-2">Prescribed Medications</h3>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                {report.consultation.prescriptions.length > 0 ? (
                                    <ol className="list-decimal list-inside space-y-2">
                                        {report.consultation.prescriptions.map((prescription, index) => (
                                            <li key={index} className="text-gray-700 font-medium">
                                                {prescription.medicine}
                                            </li>
                                        ))}
                                    </ol>
                                ) : (
                                    <p className="text-gray-500">No prescriptions provided</p>
                                )}
                            </div>
                        </div>

                        {/* Recommendations */}
                        <div className="mb-6">
                            <h3 className="font-semibold mb-2">Recommendations & Advice</h3>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                {report.consultation.recommendations.length > 0 ? (
                                    <ul className="list-disc list-inside space-y-1">
                                        {report.consultation.recommendations.map((rec, index) => (
                                            <li key={index} className="text-gray-700">{rec}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-gray-500">No specific recommendations recorded</p>
                                )}
                            </div>
                        </div>

                        {/* Follow-up */}
                        <div className="mb-6">
                            <h3 className="font-semibold mb-2">Follow-up Instructions</h3>
                            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
                                <p className="text-gray-800">{report.consultation.followUpInstructions}</p>
                            </div>
                        </div>
                    </div>

                    {/* Summary Statistics */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold mb-4 text-blue-600">Consultation Summary</h2>
                        <div className="grid grid-cols-4 gap-4">
                            <div className="bg-blue-50 p-4 rounded-lg text-center">
                                <p className="text-2xl font-bold text-blue-600">
                                    {report.summary.totalMessages}
                                </p>
                                <p className="text-sm text-gray-600">Total Messages</p>
                            </div>
                            <div className="bg-green-50 p-4 rounded-lg text-center">
                                <p className="text-2xl font-bold text-green-600">
                                    {report.summary.symptomsDiscussed}
                                </p>
                                <p className="text-sm text-gray-600">Symptoms Discussed</p>
                            </div>
                            <div className="bg-purple-50 p-4 rounded-lg text-center">
                                <p className="text-2xl font-bold text-purple-600">
                                    {report.summary.prescriptionCount}
                                </p>
                                <p className="text-sm text-gray-600">Prescriptions</p>
                            </div>
                            <div className="bg-yellow-50 p-4 rounded-lg text-center">
                                <p className="text-2xl font-bold text-yellow-600">
                                    {report.summary.hasFollowUp ? "Yes" : "No"}
                                </p>
                                <p className="text-sm text-gray-600">Follow-up Required</p>
                            </div>
                        </div>
                    </div>

                    {/* Conversation Transcript */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold mb-4 text-blue-600">Complete Conversation Transcript</h2>
                        <div className="border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
                            {report.conversationTranscript.map((message) => (
                                <div
                                    key={message.messageNumber}
                                    className={`mb-4 p-3 rounded-lg ${message.role === "Doctor"
                                        ? "bg-blue-50 ml-8"
                                        : "bg-gray-50 mr-8"
                                        }`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-semibold text-sm">{message.role}</span>
                                        {message.timestamp && (
                                            <span className="text-xs text-gray-500">
                                                {new Date(message.timestamp).toLocaleTimeString()}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-gray-700 text-sm">{message.content}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Disclaimer */}
                    <div className="border-t-2 border-gray-200 pt-6">
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-sm text-red-800">
                                <strong>⚠️ Disclaimer:</strong> {report.disclaimer}
                            </p>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-8 text-center text-sm text-gray-500">
                        <p>This is a computer-generated report and does not require a signature.</p>
                        <p className="mt-2">For any queries, please contact your healthcare provider.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportPage;