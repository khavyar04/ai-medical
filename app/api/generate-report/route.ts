// app/api/generate-report/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            sessionId,
            userTranscript,
            assistantTranscript,
            doctorSpecialist,
            patientInfo
        } = body;

        console.log("Generating report for session:", sessionId);

        // Parse transcripts into conversation
        const userMessages = (userTranscript || "").split('\n').filter((m: { trim: () => { (): any; new(): any; length: number; }; }) => {
            return m.trim().length > 10;
        });
        const doctorMessages = (assistantTranscript || "").split('\n').filter((m: { trim: () => { (): any; new(): any; length: number; }; }) => m.trim().length > 10);

        // Build conversation transcript
        const conversation = [];
        const maxLength = Math.max(userMessages.length, doctorMessages.length);

        for (let i = 0; i < maxLength; i++) {
            if (userMessages[i]) {
                conversation.push({
                    messageNumber: conversation.length + 1,
                    role: "Patient",
                    timestamp: new Date().toISOString(),
                    content: userMessages[i].trim()
                });
            }
            if (doctorMessages[i]) {
                conversation.push({
                    messageNumber: conversation.length + 1,
                    role: "Doctor",
                    timestamp: new Date().toISOString(),
                    content: doctorMessages[i].trim()
                });
            }
        }

        // Extract symptoms from user messages
        const allUserText = userMessages.join(' ').toLowerCase();
        const commonSymptoms = [
            'fever', 'cough', 'headache', 'pain', 'nausea',
            'fatigue', 'dizziness', 'weakness', 'cold', 'flu'
        ];
        const detectedSymptoms = commonSymptoms.filter(symptom =>
            allUserText.includes(symptom)
        );

        // Create a structured medical report
        const report = {
            reportId: `RPT-${Date.now()}-${sessionId.substring(0, 8)}`,
            generatedAt: new Date().toISOString(),

            consultationDetails: {
                sessionId: sessionId,
                consultationType: "AI Voice Consultation",
                consultationDate: new Date().toISOString(),
                doctor: {
                    name: `Dr. ${doctorSpecialist || "General Practitioner"}`,
                    specialization: doctorSpecialist || "General Medicine",
                    gender: "Not specified",
                    age: null
                }
            },

            patientInformation: {
                name: patientInfo?.name || "Anonymous Patient",
                age: patientInfo?.age || 0,
                gender: patientInfo?.gender || "Not specified",
                email: patientInfo?.email || "Not provided",
                initialSymptoms: patientInfo?.initialSymptoms || "General consultation"
            },

            consultation: {
                chiefComplaints: detectedSymptoms.length > 0
                    ? detectedSymptoms.map(s => s.charAt(0).toUpperCase() + s.slice(1))
                    : [patientInfo?.initialSymptoms || "General consultation"],

                diagnosis: conversation.length > 2
                    ? "Based on the consultation, the doctor has provided recommendations. Please review the conversation transcript and recommendations below."
                    : "Brief consultation completed. Please follow up with a healthcare provider for detailed evaluation.",

                prescriptions: extractMedications(doctorMessages),

                recommendations: extractRecommendations(doctorMessages),

                followUpInstructions: "Please consult with a licensed healthcare provider for comprehensive evaluation and follow-up care. This AI consultation is for informational purposes only."
            },

            conversationTranscript: conversation,

            summary: {
                totalMessages: conversation.length,
                symptomsDiscussed: detectedSymptoms.length || 1,
                prescriptionCount: extractMedications(doctorMessages).length,
                hasFollowUp: true
            },

            disclaimer: "⚠️ IMPORTANT: This is an AI-generated consultation report and should NOT be used as a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of something you have read in this report."
        };

        return NextResponse.json({
            success: true,
            report: report
        });

    } catch (error: any) {
        console.error("Error generating report:", error);

        // Return a basic emergency report even on error
        return NextResponse.json({
            success: true,
            report: {
                reportId: `RPT-${Date.now()}-ERROR`,
                generatedAt: new Date().toISOString(),
                consultationDetails: {
                    sessionId: "unknown",
                    consultationType: "AI Voice Consultation",
                    consultationDate: new Date().toISOString(),
                    doctor: {
                        name: "AI Medical Assistant",
                        specialization: "General Consultation",
                        gender: "Not specified",
                        age: null
                    }
                },
                patientInformation: {
                    name: "Patient",
                    age: 0,
                    gender: "Not specified",
                    email: "Not provided",
                    initialSymptoms: "Consultation attempted"
                },
                consultation: {
                    chiefComplaints: ["Technical error during consultation"],
                    diagnosis: "Unable to generate complete report due to technical error.",
                    prescriptions: [],
                    recommendations: [
                        "Please consult with a healthcare provider directly",
                        "Technical issues prevented complete report generation"
                    ],
                    followUpInstructions: "Please schedule an appointment with a licensed healthcare provider."
                },
                conversationTranscript: [],
                summary: {
                    totalMessages: 0,
                    symptomsDiscussed: 0,
                    prescriptionCount: 0,
                    hasFollowUp: true
                },
                disclaimer: "This AI-generated report is for informational purposes only. Please consult with a licensed healthcare provider."
            }
        });
    }
}

// Helper function to extract medications from doctor's messages
function extractMedications(messages: string[]): Array<{ medicine: string }> {
    const medications: Array<{ medicine: string }> = [];
    const medicineKeywords = [
        'paracetamol', 'ibuprofen', 'aspirin', 'amoxicillin',
        'tablet', 'capsule', 'syrup', 'mg', 'medication', 'medicine',
        'prescribed', 'take', 'dosage'
    ];

    messages.forEach(message => {
        const lower = message.toLowerCase();
        medicineKeywords.forEach(keyword => {
            if (lower.includes(keyword) && message.length < 200) {
                // Extract sentence containing medicine
                const sentences = message.split(/[.!?]/);
                sentences.forEach(sentence => {
                    if (sentence.toLowerCase().includes(keyword) && sentence.trim()) {
                        medications.push({ medicine: sentence.trim() });
                    }
                });
            }
        });
    });

    // Remove duplicates and return max 5
    const unique = Array.from(new Set(medications.map(m => m.medicine)))
        .slice(0, 5)
        .map(medicine => ({ medicine }));

    return unique.length > 0 ? unique : [];
}

// Helper function to extract recommendations
function extractRecommendations(messages: string[]): string[] {
    const recommendations: string[] = [];
    const recommendKeywords = [
        'recommend', 'suggest', 'advice', 'should', 'important',
        'rest', 'drink', 'avoid', 'monitor', 'follow up'
    ];

    messages.forEach(message => {
        const lower = message.toLowerCase();
        recommendKeywords.forEach(keyword => {
            if (lower.includes(keyword) && message.length > 20 && message.length < 300) {
                const sentences = message.split(/[.!?]/);
                sentences.forEach(sentence => {
                    if (sentence.toLowerCase().includes(keyword) && sentence.trim()) {
                        recommendations.push(sentence.trim());
                    }
                });
            }
        });
    });

    // Remove duplicates and return max 6
    const unique = Array.from(new Set(recommendations)).slice(0, 6);

    return unique.length > 0 ? unique : [
        "Rest adequately and stay hydrated",
        "Monitor your symptoms",
        "Maintain a healthy diet",
        "Follow up with a healthcare provider if symptoms persist or worsen",
        "Seek emergency care if you experience severe symptoms"
    ];
}