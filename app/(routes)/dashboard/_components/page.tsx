"use client";

import axios from "axios";
import { useParams } from "next/navigation";
import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { Circle, PhoneCall, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import Vapi from "@vapi-ai/web";

interface Message {
    role: "assistant" | "user";
    transcript: string;
}

function MedicalVoiceAgent() {
    const params = useParams();
    const sessionId = (params?.sessionid || params?.sessionId) as string;

    // ✅ Keep sessionId in a ref so it's never stale inside async callbacks
    const sessionIdRef = useRef<string>("");
    useEffect(() => {
        if (sessionId) {
            sessionIdRef.current = sessionId;
            console.log("✅ sessionIdRef set to:", sessionId);
        }
    }, [sessionId]);

    const [sessionDetail, setSessionDetail] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [loading, setLoading] = useState(false);
    const [assistantMsg, setAssistantMsg] = useState("");
    const [userMsg, setUserMsg] = useState("");
    const [report, setReport] = useState<any>(null);
    const [generatingReport, setGeneratingReport] = useState(false);
    const [reportError, setReportError] = useState<string>("");
    const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([]);
    const [loadingHospitals, setLoadingHospitals] = useState(false);

    const vapiInstance = useRef<any>(null);
    const conversationHistory = useRef<string[]>([]);

    useEffect(() => {
        if (!sessionId) {
            console.error("❌ No sessionId in params:", params);
            return;
        }
        GetSessionDetail();
    }, [sessionId]);

    const GetSessionDetail = async () => {
        const id = sessionIdRef.current || sessionId;
        if (!id) return;
        try {
            const result = await axios.get(`/api/session-chat?sessionid=${id}`);
            setSessionDetail(result.data);
            console.log("✅ Session Detail loaded:", result.data);
        } catch (error: any) {
            console.error("❌ Error fetching session:", error?.response?.data || error?.message);
        }
    };

    const StartCall = async () => {
        const id = sessionIdRef.current || sessionId;
        if (!id) {
            alert("Cannot start call: Session ID is missing");
            return;
        }

        setLoading(true);
        const apiKey = process.env.NEXT_PUBLIC_VAPI_API_KEY;
        const assistantId = process.env.NEXT_PUBLIC_VAPI_VOICE_ASSISTANT_ID;

        if (!apiKey || !assistantId) {
            alert("Vapi configuration is missing. Check your environment variables.");
            setLoading(false);
            return;
        }

        try {
            const vapi = new Vapi(apiKey);
            vapiInstance.current = vapi;
            await vapi.start(assistantId);

            vapi.on("call-start", () => {
                setIsConnected(true);
                setLoading(false);
                // Reset conversation for new call
                conversationHistory.current = [];
                console.log("✅ Call started, conversation reset");
            });

            vapi.on("call-end", () => {
                setIsConnected(false);
                setLoading(false);
                console.log("📞 Call ended. Transcript lines:", conversationHistory.current.length);
            });

            vapi.on("message", (msg: any) => {
                // ✅ FIX: Relaxed filters — capture any message with content
                // Old code required length > 10 AND ending in [.!?], dropping most messages

                if (msg.role === "assistant" && msg.transcript) {
                    const text = msg.transcript.trim();
                    if (text.length > 0) {
                        setAssistantMsg(text);
                        // Only add to history if it's a complete-looking message (avoid dupes of streaming partials)
                        if (text.length > 5) {
                            // Replace last assistant line if it's a prefix of this one (streaming update)
                            const lastIdx = conversationHistory.current
                                .findLastIndex((l) => l.startsWith("Assistant:"));
                            if (lastIdx !== -1 && text.startsWith(
                                conversationHistory.current[lastIdx].replace("Assistant: ", "").substring(0, 20)
                            )) {
                                conversationHistory.current[lastIdx] = `Assistant: ${text}`;
                            } else {
                                conversationHistory.current.push(`Assistant: ${text}`);
                            }
                        }
                    }
                }

                if (msg.role === "user" && msg.transcript) {
                    const text = msg.transcript.trim();
                    if (text.length > 0) {
                        setUserMsg(text);
                        if (text.length > 5) {
                            const lastIdx = conversationHistory.current
                                .findLastIndex((l) => l.startsWith("User:"));
                            if (lastIdx !== -1 && text.startsWith(
                                conversationHistory.current[lastIdx].replace("User: ", "").substring(0, 20)
                            )) {
                                conversationHistory.current[lastIdx] = `User: ${text}`;
                            } else {
                                conversationHistory.current.push(`User: ${text}`);
                            }
                        }
                    }
                }
            });

            vapi.on("error", (error: any) => {
                console.error("❌ Vapi Error:", error);
                alert(`Call error: ${error.message || "Unknown error"}`);
                setIsConnected(false);
                setLoading(false);
            });

        } catch (error: any) {
            console.error("❌ Failed to start call:", error);
            alert(`Failed to start call: ${error.message}`);
            setLoading(false);
        }
    };

    const EndCall = async () => {
        if (!vapiInstance.current) {
            alert("No active call to end");
            return;
        }
        vapiInstance.current.stop();
        setIsConnected(false);
        setLoading(false);
        console.log("📞 Ending call. Total transcript lines:", conversationHistory.current.length);

        // Give Vapi a moment to flush final transcript messages
        setTimeout(() => GenerateDetailedReport(), 1500);
    };

    const getDoctorSpecialist = () =>
        sessionDetail?.specialist ||
        sessionDetail?.doctor?.specialist ||
        "General Physician";

    const getDoctorImage = () =>
        sessionDetail?.image ||
        sessionDetail?.doctor?.image ||
        "/doctor1.png";

    const GenerateDetailedReport = async () => {
        setReportError("");

        const finalSessionId = sessionIdRef.current || sessionId;
        console.log("📝 GenerateReport - sessionId:", finalSessionId);
        console.log("📝 Transcript lines captured:", conversationHistory.current.length);
        console.log("📝 Transcript:", conversationHistory.current);

        if (!finalSessionId) {
            const msg = "Session ID is missing. Please go back and start a new consultation.";
            setReportError(msg);
            alert(msg);
            return;
        }

        setGeneratingReport(true);

        try {
            const userTranscript = conversationHistory.current
                .filter((m) => m.startsWith("User:"))
                .map((m) => m.replace("User: ", ""))
                .join("\n");

            const assistantTranscript = conversationHistory.current
                .filter((m) => m.startsWith("Assistant:"))
                .map((m) => m.replace("Assistant: ", ""))
                .join("\n");

            const requestBody = {
                sessionId: finalSessionId,
                userTranscript: userTranscript || "Patient had a general consultation",
                assistantTranscript: assistantTranscript || "Doctor provided general health advice",
                doctorSpecialist: getDoctorSpecialist(),
                patientInfo: sessionDetail?.patientInfo || null,
            };

            console.log("📤 Sending to /api/generate-report:", requestBody);

            const response = await fetch("/api/generate-report", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody),
            });

            const data = await response.json();
            console.log("📄 Report response:", data);

            if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);

            if (data.success && data.report) {
                setReport(data.report);
                setReportError("");
                setTimeout(() => fetchNearbyHospitals(), 500);
            } else {
                throw new Error(data.error || "Failed to generate report");
            }
        } catch (error: any) {
            console.error("❌ Report generation error:", error);
            setReportError(`Report generation failed: ${error.message}`);
        } finally {
            setGeneratingReport(false);
        }
    };

    const fetchNearbyHospitals = async () => {
        setLoadingHospitals(true);
        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                if (!navigator.geolocation) reject(new Error("Geolocation not supported"));
                else navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true, timeout: 10000, maximumAge: 0,
                });
            });

            const { latitude, longitude } = position.coords;
            const overpassQuery = `
                [out:json][timeout:25];
                (
                    node["amenity"="hospital"](around:5000,${latitude},${longitude});
                    node["amenity"="clinic"](around:5000,${latitude},${longitude});
                    node["healthcare"="hospital"](around:5000,${latitude},${longitude});
                    way["amenity"="hospital"](around:5000,${latitude},${longitude});
                    way["amenity"="clinic"](around:5000,${latitude},${longitude});
                );
                out body center;
            `;

            const response = await fetch("https://overpass-api.de/api/interpreter", {
                method: "POST", body: overpassQuery,
            });
            if (!response.ok) throw new Error("Failed to fetch hospital data");

            const data = await response.json();
            const hospitals = data.elements
                .map((h: any) => {
                    const lat = h.lat || h.center?.lat;
                    const lon = h.lon || h.center?.lon;
                    if (!lat || !lon) return null;
                    return {
                        name: h.tags?.name || "Unnamed Healthcare Facility",
                        address: h.tags?.["addr:full"] || h.tags?.["addr:street"] ||
                            `${h.tags?.["addr:city"] || ""} ${h.tags?.["addr:state"] || ""}`.trim() ||
                            "Address not available",
                        phone: h.tags?.phone || h.tags?.["contact:phone"] || "Not available",
                        emergency: h.tags?.emergency === "yes",
                        lat, lon,
                        distance: calculateDistance(latitude, longitude, lat, lon),
                        type: h.tags?.amenity || h.tags?.healthcare || "healthcare",
                    };
                })
                .filter(Boolean)
                .sort((a: any, b: any) => a.distance - b.distance)
                .slice(0, 15);

            setNearbyHospitals(hospitals);
            if (hospitals.length === 0) alert("No hospitals found within 5km.");
        } catch (error: any) {
            if (error.code === 1) alert("Location permission denied.");
            else if (error.code === 2) alert("Unable to determine your location.");
            else if (error.code === 3) alert("Location request timed out.");
            else alert(`Error finding hospitals: ${error.message}`);
        } finally {
            setLoadingHospitals(false);
        }
    };

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    if (!sessionId) {
        return (
            <div className="p-8 text-center">
                <p className="text-red-600 text-lg">❌ Error: Session ID is missing</p>
                <p className="text-gray-600 mt-2">Please go back and select a doctor.</p>
            </div>
        );
    }

    // ✅ FIX: Map API response fields correctly to what the UI renders
    const renderReport = () => {
        if (!report) return null;

        // The API returns a nested structure — flatten for display
        const sessionIdDisplay = report.consultationDetails?.sessionId || report.sessionId || sessionId;
        const doctorName = report.consultationDetails?.doctor?.name || report.agent || getDoctorSpecialist();
        const dateDisplay = report.consultationDetails?.consultationDate || report.generatedAt || report.timestamp;
        const chiefComplaints = report.consultation?.chiefComplaints || report.symptoms || [];
        const diagnosis = report.consultation?.diagnosis || report.summary || "";
        const recommendations = report.consultation?.recommendations || report.recommendations || [];
        const prescriptions = report.consultation?.prescriptions || [];
        const transcript = report.conversationTranscript || [];
        const disclaimer = report.disclaimer || "";

        return (
            <div className="space-y-4">
                <div className="border-b pb-4">
                    <p><strong>Session ID:</strong> {sessionIdDisplay}</p>
                    <p><strong>Doctor:</strong> {doctorName}</p>
                    <p><strong>Date:</strong> {dateDisplay ? new Date(dateDisplay).toLocaleString() : "N/A"}</p>
                </div>

                {chiefComplaints.length > 0 && (
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Chief Complaints</h3>
                        <ul className="list-disc list-inside space-y-1">
                            {chiefComplaints.map((c: string, i: number) => (
                                <li key={i} className="text-gray-700">{c}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {diagnosis && (
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Diagnosis / Summary</h3>
                        <p className="text-gray-700">{diagnosis}</p>
                    </div>
                )}

                {prescriptions.length > 0 && (
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Prescriptions</h3>
                        <ul className="list-disc list-inside space-y-1">
                            {prescriptions.map((p: any, i: number) => (
                                <li key={i} className="text-gray-700">{p.medicine || p}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {recommendations.length > 0 && (
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Recommendations</h3>
                        <ol className="list-decimal list-inside space-y-2">
                            {recommendations.map((r: string, i: number) => (
                                <li key={i} className="text-gray-700">{r}</li>
                            ))}
                        </ol>
                    </div>
                )}

                {transcript.length > 0 && (
                    <div>
                        <h3 className="font-semibold text-lg mb-2">Consultation Transcript</h3>
                        <div className="space-y-2 max-h-60 overflow-y-auto bg-gray-50 p-3 rounded-lg">
                            {transcript.map((entry: any, i: number) => (
                                <div key={i} className={`p-2 rounded ${entry.role === "Doctor" ? "bg-blue-50" : "bg-green-50"}`}>
                                    <p className="text-xs font-semibold text-gray-500">{entry.role}</p>
                                    <p className="text-sm text-gray-800">{entry.content}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {disclaimer && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                        <p className="text-xs text-yellow-800">{disclaimer}</p>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="p-4 min-h-screen bg-gradient-to-b from-blue-50 to-white">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Medical Voice Consultation</h1>
                    <p className="text-sm text-gray-500 mt-2">Session ID: {sessionId}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
                    <div className="flex flex-col items-center">
                        <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-blue-200 mb-4">
                            <Image
                                src={getDoctorImage()}
                                alt={getDoctorSpecialist()}
                                width={128}
                                height={128}
                                className="object-cover"
                            />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 capitalize">
                            Dr. {getDoctorSpecialist()}
                        </h2>
                        <p className="text-gray-600">AI {getDoctorSpecialist()} Specialist</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
                    <div className="space-y-4">
                        {assistantMsg && (
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <p className="text-xs text-gray-500 mb-1">Assistant</p>
                                <p className="text-gray-800">{assistantMsg}</p>
                            </div>
                        )}
                        {userMsg && (
                            <div className="bg-green-50 p-4 rounded-lg">
                                <p className="text-xs text-gray-500 mb-1">You</p>
                                <p className="text-gray-800">{userMsg}</p>
                            </div>
                        )}
                        {!assistantMsg && !userMsg && (
                            <p className="text-center text-gray-400 text-sm py-4">
                                Start a call to begin your consultation
                            </p>
                        )}
                    </div>

                    <div className="flex justify-center mt-6">
                        <Button
                            onClick={isConnected ? EndCall : StartCall}
                            disabled={loading}
                            className={`px-8 py-6 rounded-full text-lg font-semibold transition-all ${
                                isConnected ? "bg-red-500 hover:bg-red-600" : "bg-blue-500 hover:bg-blue-600"
                            }`}
                        >
                            {loading ? "Connecting..." : isConnected ? (
                                <><PhoneOff className="mr-2" /> End Call</>
                            ) : (
                                <><PhoneCall className="mr-2" /> Start Call</>
                            )}
                        </Button>
                    </div>

                    {isConnected && (
                        <div className="flex justify-center items-center mt-4 space-x-2">
                            <Circle className="w-3 h-3 text-green-500 fill-green-500 animate-pulse" />
                            <span className="text-sm text-green-600 font-medium">Connected</span>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">Medical Consultation Report</h2>
                        {!generatingReport && (
                            <Button
                                onClick={GenerateDetailedReport}
                                className="bg-green-500 hover:bg-green-600 text-white"
                                size="sm"
                            >
                                Generate Report
                            </Button>
                        )}
                    </div>

                    {!report && !generatingReport && !reportError && (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                            <p className="text-gray-500 mb-2">
                                No report generated yet. Complete a call to generate a detailed report.
                            </p>
                            <p className="text-sm text-gray-400">
                                Transcript lines captured: {conversationHistory.current.length}
                            </p>
                        </div>
                    )}

                    {generatingReport && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                            <p className="text-gray-600">Generating detailed medical report...</p>
                            <p className="text-sm text-gray-400 mt-2">This may take 10–30 seconds</p>
                        </div>
                    )}

                    {reportError && !generatingReport && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                            <p className="text-red-800 font-semibold">❌ Error:</p>
                            <p className="text-red-600 text-sm mt-1">{reportError}</p>
                            <Button
                                onClick={GenerateDetailedReport}
                                className="mt-3 bg-red-500 hover:bg-red-600"
                                size="sm"
                            >
                                Try Again
                            </Button>
                        </div>
                    )}

                    {report && renderReport()}
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">🏥 Nearby Hospitals & Clinics</h2>
                        <Button onClick={fetchNearbyHospitals} variant="outline" size="sm" disabled={loadingHospitals}>
                            {loadingHospitals ? "Searching..." : "Find Nearby"}
                        </Button>
                    </div>

                    {!loadingHospitals && nearbyHospitals.length === 0 && (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                            <p className="text-gray-600 mb-3">📍 Find healthcare facilities near your current location</p>
                            <Button onClick={fetchNearbyHospitals} className="bg-blue-500 hover:bg-blue-600">
                                Use My Location
                            </Button>
                            <p className="text-xs text-gray-400 mt-3">We'll use your device's GPS to find nearby hospitals</p>
                        </div>
                    )}

                    {loadingHospitals && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3"></div>
                            <p className="text-gray-600">Getting your location...</p>
                        </div>
                    )}

                    {nearbyHospitals.length > 0 && (
                        <div className="space-y-4 max-h-96 overflow-y-auto">
                            {nearbyHospitals.map((hospital, idx) => (
                                <div key={idx} className="border rounded-lg p-4">
                                    <h3 className="font-semibold text-lg">{hospital.name}</h3>
                                    <p className="text-sm text-gray-600">📍 {hospital.address}</p>
                                    <p className="text-sm text-gray-600">📞 {hospital.phone}</p>
                                    <p className="text-sm text-gray-600">📏 {hospital.distance.toFixed(1)} km away</p>
                                    <div className="flex gap-2 mt-2">
                                        <Button size="sm" onClick={() =>
                                            window.open(`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lon}`)
                                        }>
                                            Directions
                                        </Button>
                                        {hospital.phone !== "Not available" && (
                                            <Button size="sm" variant="outline" onClick={() => window.open(`tel:${hospital.phone}`)}>
                                                Call
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default MedicalVoiceAgent;