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
    const lastUserMessage = useRef<string>("");
    const lastAssistantMessage = useRef<string>("");

    useEffect(() => {
        console.log("🔍 Component mounted - Debug info:");
        console.log("  - Full params object:", params);
        console.log("  - params.sessionid:", params?.sessionid);
        console.log("  - params.sessionId:", params?.sessionId);
        console.log("  - Final sessionId:", sessionId);

        if (!sessionId) {
            console.error("❌ No sessionId found in URL!");
            alert("Error: Session ID is missing. Please go back and select a doctor.");
            return;
        }
        console.log("✅ SessionId loaded:", sessionId);
        GetSessionDetail();
    }, [sessionId]);

    const GetSessionDetail = async () => {
        if (!sessionId) {
            console.error("❌ No sessionId available");
            return;
        }

        try {
            console.log("🔍 Fetching session detail for:", sessionId);
            const result = await axios.post("/api/session-chat", {
                sessionid: sessionId,
            });
            setSessionDetail(result.data);
            console.log("✅ Session Detail loaded:", result.data);
        } catch (error) {
            console.error("❌ Error fetching session:", error);
        }
    };

    const StartCall = async () => {
        if (!sessionId) {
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
            console.log("🎤 Starting call...");
            const vapi = new Vapi(apiKey);
            vapiInstance.current = vapi;

            await vapi.start(assistantId);

            vapi.on("call-start", () => {
                console.log("✅ Call started");
                setIsConnected(true);
                setLoading(false);
            });

            vapi.on("call-end", () => {
                console.log("❌ Call ended");
                setIsConnected(false);
                setLoading(false);
            });

            vapi.on("message", (msg: Message) => {
                if (msg.role === "assistant" && msg.transcript) {
                    const newMessage = msg.transcript.trim();
                    if (newMessage !== lastAssistantMessage.current && newMessage.length > 10) {
                        if (/[.!?]$/.test(newMessage)) {
                            setAssistantMsg(newMessage);
                            lastAssistantMessage.current = newMessage;
                            conversationHistory.current.push(`Assistant: ${newMessage}`);
                        }
                    }
                }

                if (msg.role === "user" && msg.transcript) {
                    const newMessage = msg.transcript.trim();
                    if (newMessage !== lastUserMessage.current && newMessage.length > 10) {
                        if (/[.!?]$/.test(newMessage)) {
                            setUserMsg(newMessage);
                            lastUserMessage.current = newMessage;
                            conversationHistory.current.push(`User: ${newMessage}`);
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

        console.log("📞 Ending call...");
        vapiInstance.current.stop();
        setIsConnected(false);
        setLoading(false);

        setTimeout(() => {
            GenerateDetailedReport();
        }, 1000);
    };

    // ✅ FIXED: Get doctor specialist from multiple possible locations
    const getDoctorSpecialist = () => {
        return sessionDetail?.specialist ||
            sessionDetail?.selectedDoctor?.specialist ||
            sessionDetail?.doctor?.specialist ||
            "General Physician";
    };

    // ✅ FIXED: Get doctor image from multiple possible locations
    const getDoctorImage = () => {
        return sessionDetail?.image ||
            sessionDetail?.selectedDoctor?.image ||
            sessionDetail?.doctor?.image ||
            "/doctor1.png";
    };

    const GenerateDetailedReport = async () => {
        setReportError("");

        const finalSessionId = sessionId || params?.sessionid || sessionDetail?.sessionid;

        console.log("🔍 DEBUG - SessionId sources:");
        console.log("  - Final sessionId:", finalSessionId);

        if (!finalSessionId) {
            const errorMsg = `Missing sessionId`;
            console.error("❌", errorMsg);
            setReportError(errorMsg);
            alert(errorMsg);
            return;
        }

        setGeneratingReport(true);

        try {
            const userTranscript = conversationHistory.current
                .filter((msg) => msg.startsWith("User:"))
                .map((msg) => msg.replace("User: ", ""))
                .join("\n");

            const assistantTranscript = conversationHistory.current
                .filter((msg) => msg.startsWith("Assistant:"))
                .map((msg) => msg.replace("Assistant: ", ""))
                .join("\n");

            const requestBody = {
                sessionId: finalSessionId,
                userTranscript: userTranscript,
                assistantTranscript: assistantTranscript,
                doctorSpecialist: getDoctorSpecialist(),
            };

            console.log("📝 Sending to API:", requestBody);

            const response = await fetch("/api/generate-report", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
            });

            const data = await response.json();
            console.log("📄 API Response:", data);

            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }

            if (data.success && data.report) {
                setReport(data.report);
                setReportError("");
                console.log("✅ Report generated successfully");

                setTimeout(() => {
                    fetchNearbyHospitals();
                }, 500);
            } else {
                throw new Error(data.error || "Failed to generate report");
            }
        } catch (error: any) {
            console.error("❌ Report generation error:", error);
            const errorMsg = `Report generation failed: ${error.message}`;
            setReportError(errorMsg);
            alert(errorMsg);
        } finally {
            setGeneratingReport(false);
        }
    };

    const fetchNearbyHospitals = async () => {
        setLoadingHospitals(true);
        console.log("🏥 Fetching nearby hospitals using GPS...");

        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                if (!navigator.geolocation) {
                    reject(new Error("Geolocation not supported"));
                    return;
                }

                navigator.geolocation.getCurrentPosition(
                    resolve,
                    reject,
                    {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 0
                    }
                );
            });

            const { latitude, longitude } = position.coords;
            console.log("📍 GPS location:", { latitude, longitude });
            console.log("📍 Accuracy:", position.coords.accuracy, "meters");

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
                method: "POST",
                body: overpassQuery,
            });

            if (!response.ok) {
                throw new Error("Failed to fetch hospital data");
            }

            const data = await response.json();
            console.log("🏥 Found", data.elements.length, "healthcare facilities");

            const hospitals = data.elements
                .map((hospital: any) => {
                    const lat = hospital.lat || hospital.center?.lat;
                    const lon = hospital.lon || hospital.center?.lon;

                    if (!lat || !lon) return null;

                    return {
                        name: hospital.tags?.name || "Unnamed Healthcare Facility",
                        address: hospital.tags?.["addr:full"] ||
                            hospital.tags?.["addr:street"] ||
                            `${hospital.tags?.["addr:city"] || ""} ${hospital.tags?.["addr:state"] || ""}`.trim() ||
                            "Address not available",
                        phone: hospital.tags?.phone ||
                            hospital.tags?.["contact:phone"] ||
                            "Not available",
                        emergency: hospital.tags?.emergency === "yes",
                        lat: lat,
                        lon: lon,
                        distance: calculateDistance(latitude, longitude, lat, lon),
                        type: hospital.tags?.amenity || hospital.tags?.healthcare || "healthcare"
                    };
                })
                .filter((h: any) => h !== null)
                .sort((a: any, b: any) => a.distance - b.distance)
                .slice(0, 15);

            console.log("✅ Processed", hospitals.length, "nearest hospitals");
            setNearbyHospitals(hospitals);

            if (hospitals.length === 0) {
                alert("No hospitals found within 5km.");
            }
        } catch (error: any) {
            console.error("❌ Error fetching hospitals:", error);

            if (error.code === 1) {
                alert("Location permission denied. Please enable location access.");
            } else if (error.code === 2) {
                alert("Unable to determine your location.");
            } else if (error.code === 3) {
                alert("Location request timed out.");
            } else {
                alert(`Error finding hospitals: ${error.message}`);
            }
        } finally {
            setLoadingHospitals(false);
        }
    };

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    if (!sessionId) {
        return (
            <div className="p-8 text-center">
                <p className="text-red-600 text-lg">❌ Error: Session ID is missing</p>
                <p className="text-gray-600 mt-2">Please go back and select a doctor.</p>
            </div>
        );
    }

    return (
        <div className="p-4 min-h-screen bg-gradient-to-b from-blue-50 to-white">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">
                        Medical Voice Consultation
                    </h1>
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
                        <p className="text-gray-600">
                            AI {getDoctorSpecialist()} Specialist
                        </p>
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
                    </div>

                    <div className="flex justify-center mt-6">
                        <Button
                            onClick={isConnected ? EndCall : StartCall}
                            disabled={loading}
                            className={`px-8 py-6 rounded-full text-lg font-semibold transition-all ${isConnected
                                ? "bg-red-500 hover:bg-red-600"
                                : "bg-blue-500 hover:bg-blue-600"
                                }`}
                        >
                            {loading ? (
                                "Connecting..."
                            ) : isConnected ? (
                                <>
                                    <PhoneOff className="mr-2" /> End Call
                                </>
                            ) : (
                                <>
                                    <PhoneCall className="mr-2" /> Start Call
                                </>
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

                    {!report && !generatingReport && (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                            <p className="text-gray-500 mb-4">
                                No report generated yet. Complete a call to generate a detailed report.
                            </p>
                            <p className="text-sm text-gray-400">
                                Messages recorded: {conversationHistory.current.length}
                            </p>
                        </div>
                    )}

                    {generatingReport && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                            <p className="text-gray-600">Generating detailed medical report...</p>
                            <p className="text-sm text-gray-400 mt-2">This may take 10-30 seconds</p>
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

                    {report && (
                        <div className="space-y-4">
                            <div className="border-b pb-4">
                                <p><strong>Session ID:</strong> {report.sessionId}</p>
                                <p><strong>Doctor:</strong> {report.agent}</p>
                                <p><strong>Date:</strong> {new Date(report.timestamp).toLocaleString()}</p>
                            </div>

                            <div>
                                <h3 className="font-semibold text-lg mb-2">Chief Complaint</h3>
                                <p className="text-gray-700">{report.chiefComplaint}</p>
                            </div>

                            <div>
                                <h3 className="font-semibold text-lg mb-2">Summary</h3>
                                <p className="text-gray-700">{report.summary}</p>
                            </div>

                            {report.symptoms && report.symptoms.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-lg mb-2">Symptoms</h3>
                                    <ul className="list-disc list-inside space-y-1">
                                        {report.symptoms.map((symptom: string, idx: number) => (
                                            <li key={idx} className="text-gray-700">{symptom}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {report.recommendations && report.recommendations.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-lg mb-2">Recommendations</h3>
                                    <ol className="list-decimal list-inside space-y-2">
                                        {report.recommendations.map((rec: string, idx: number) => (
                                            <li key={idx} className="text-gray-700">{rec}</li>
                                        ))}
                                    </ol>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-bold">🏥 Nearby Hospitals & Clinics</h2>
                        <Button
                            onClick={fetchNearbyHospitals}
                            variant="outline"
                            size="sm"
                            disabled={loadingHospitals}
                        >
                            {loadingHospitals ? "Searching..." : "Find Nearby"}
                        </Button>
                    </div>

                    {!loadingHospitals && nearbyHospitals.length === 0 && (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                            <p className="text-gray-600 mb-3">
                                📍 Find healthcare facilities near your current location
                            </p>
                            <Button
                                onClick={fetchNearbyHospitals}
                                className="bg-blue-500 hover:bg-blue-600"
                            >
                                Use My Location
                            </Button>
                            <p className="text-xs text-gray-400 mt-3">
                                We'll use your device's GPS to find nearby hospitals
                            </p>
                        </div>
                    )}

                    {loadingHospitals && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3"></div>
                            <p className="text-gray-600">Getting your location...</p>
                            <p className="text-sm text-gray-400 mt-1">Searching for nearby healthcare facilities</p>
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
                                        <Button
                                            size="sm"
                                            onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lon}`)}
                                        >
                                            Directions
                                        </Button>
                                        {hospital.phone !== "Not available" && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => window.open(`tel:${hospital.phone}`)}
                                            >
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