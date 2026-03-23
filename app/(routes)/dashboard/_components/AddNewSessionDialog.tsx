"use client";
import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { useRouter } from "next/navigation";
import axios from "axios";

const doctors = [
    {
        id: 1,
        specialist: "General Physician",
        description: "Helps with everyday health concerns and common illnesses.",
        image: "/doctor1.png",
        agentPrompt: "You are a friendly and approachable General Physician.",
        voiceid: "Chris",
    },
    {
        id: 2,
        specialist: "Pediatrician",
        description: "Expert in children's health, from babies to teenagers.",
        image: "/doctor2.png",
        agentPrompt: "You are a kind and gentle Pediatrician.",
        voiceid: "Oliver",
    },
    {
        id: 3,
        specialist: "Dermatologist",
        description: "Handles skin issues like rashes, acne, and allergies.",
        image: "/doctor3.png",
        agentPrompt: "You are a knowledgeable Dermatologist who explains skin health clearly.",
        voiceid: "Chris",
    },
    {
        id: 4,
        specialist: "Psychologist",
        description: "Supports mental health and emotional well-being.",
        image: "/doctor4.png",
        agentPrompt: "You are a supportive and friendly Psychologist.",
        voiceid: "Raquel",
    },
    {
        id: 5,
        specialist: "Nutritionist",
        description: "Provides advice on healthy eating and wellness.",
        image: "/doctor5.png",
        agentPrompt: "You are a cheerful and motivating Nutritionist.",
        voiceid: "Melissa",
    },
    {
        id: 6,
        specialist: "Cardiologist",
        description: "Focuses on heart-related issues and cardiovascular health.",
        image: "/doctor6.png",
        agentPrompt: "You are a caring and precise Cardiologist.",
        voiceid: "Beth",
    },
];

const doctorKeywords: Record<string, number> = {
    fever: 1, cough: 1, cold: 1, headache: 1, fatigue: 1, "body pain": 1,
    child: 2, kids: 2, baby: 2,
    skin: 3, rash: 3, acne: 3, allergy: 3,
    stress: 4, depression: 4, anxiety: 4,
    weight: 5, diet: 5,
    cholesterol: 6, heart: 6, chest: 6, bp: 6,
};

interface AddNewSessionDialogProps {
    open: boolean;
    onClose: () => void;
}

const AddNewSessionDialog: React.FC<AddNewSessionDialogProps> = ({
    open,
    onClose,
}) => {
    const router = useRouter();

    // All form fields
    const [name, setName] = useState("");
    const [age, setAge] = useState("");
    const [gender, setGender] = useState("");
    const [email, setEmail] = useState("");
    const [symptoms, setSymptoms] = useState("");
    const [suggestedDoctors, setSuggestedDoctors] = useState<number[]>([]);
    const [selectedDoctor, setSelectedDoctor] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSymptomChange = (value: string) => {
        setSymptoms(value);
        const lower = value.toLowerCase();
        const matched: number[] = [];

        Object.entries(doctorKeywords).forEach(([keyword, doctorId]) => {
            if (lower.includes(keyword)) {
                if (!matched.includes(doctorId)) matched.push(doctorId);
            }
        });

        setSuggestedDoctors(matched);
    };

    const handleConsultation = async () => {
        // Validate required fields
        if (!name || !age || !gender) {
            alert("Please fill in Name, Age, and Gender.");
            return;
        }

        if (!selectedDoctor) {
            alert("Please select a doctor to start consultation.");
            return;
        }

        const chosenDoctor = doctors.find((d) => d.id === selectedDoctor);
        if (!chosenDoctor) return;

        try {
            setLoading(true);

            const response = await axios.post("/api/session-chat", {
                notes: symptoms || "New consultation session",
                doctor: chosenDoctor,
                patientInfo: {
                    name: name,
                    age: parseInt(age),
                    gender: gender,
                    email: email || "Not provided",
                    initialSymptoms: symptoms || "General consultation",
                },
            });

            const sessionId = response.data?.sessionId;
            if (sessionId) {
                onClose();
                resetForm();
                router.push(`/dashboard/medical-agent/${sessionId}`);
            } else {
                alert("Error: Session ID not found.");
            }
        } catch (error) {
            console.error("Error starting consultation:", error);
            alert("Failed to start consultation. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setName("");
        setAge("");
        setGender("");
        setEmail("");
        setSymptoms("");
        setSuggestedDoctors([]);
        setSelectedDoctor(null);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-2xl rounded-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Start New Consultation</DialogTitle>
                    <DialogDescription>
                        Fill in your details and describe your symptoms
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Patient Info Section */}
                    <div className="bg-blue-50 p-4 rounded-lg space-y-3">
                        <h3 className="font-semibold text-sm text-blue-900">Patient Information</h3>

                        <div>
                            <label className="text-sm font-medium">Full Name *</label>
                            <input
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-sm font-medium">Age *</label>
                                <input
                                    type="number"
                                    placeholder="Age"
                                    value={age}
                                    onChange={(e) => setAge(e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium">Gender *</label>
                                <select
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">Select</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium">Email (Optional)</label>
                                <input
                                    type="email"
                                    placeholder="Email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Symptoms Section */}
                    <div>
                        <label className="text-sm font-medium">Describe your symptoms:</label>
                        <Textarea
                            placeholder="e.g., fever, body pain, chest pain, headache..."
                            className="mt-2"
                            value={symptoms}
                            onChange={(e) => handleSymptomChange(e.target.value)}
                            rows={3}
                        />
                    </div>

                    {/* Doctor Selection */}
                    {suggestedDoctors.length > 0 && (
                        <div>
                            <h3 className="font-medium mb-3 text-sm">Recommended Specialists:</h3>
                            <div className="grid grid-cols-3 gap-3">
                                {doctors
                                    .filter((d) => suggestedDoctors.includes(d.id))
                                    .map((doctor) => (
                                        <div
                                            key={doctor.id}
                                            onClick={() => setSelectedDoctor(doctor.id)}
                                            className={`border rounded-lg p-3 cursor-pointer transition-all hover:shadow-md ${selectedDoctor === doctor.id
                                                ? "border-blue-500 bg-blue-50 shadow-md"
                                                : "border-gray-200"
                                                }`}
                                        >
                                            <div className="flex flex-col items-center text-center">
                                                <Image
                                                    src={doctor.image}
                                                    alt={doctor.specialist}
                                                    width={50}
                                                    height={50}
                                                    className="rounded-full mb-2"
                                                />
                                                <h4 className="font-semibold text-xs">{doctor.specialist}</h4>
                                                <p className="text-[10px] text-gray-500 mt-1">
                                                    {doctor.description}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* Show all doctors if no suggestions */}
                    {suggestedDoctors.length === 0 && symptoms && (
                        <div>
                            <h3 className="font-medium mb-3 text-sm">Select a Specialist:</h3>
                            <div className="grid grid-cols-3 gap-3">
                                {doctors.map((doctor) => (
                                    <div
                                        key={doctor.id}
                                        onClick={() => setSelectedDoctor(doctor.id)}
                                        className={`border rounded-lg p-3 cursor-pointer transition-all hover:shadow-md ${selectedDoctor === doctor.id
                                            ? "border-blue-500 bg-blue-50 shadow-md"
                                            : "border-gray-200"
                                            }`}
                                    >
                                        <div className="flex flex-col items-center text-center">
                                            <Image
                                                src={doctor.image}
                                                alt={doctor.specialist}
                                                width={50}
                                                height={50}
                                                className="rounded-full mb-2"
                                            />
                                            <h4 className="font-semibold text-xs">{doctor.specialist}</h4>
                                            <p className="text-[10px] text-gray-500 mt-1">
                                                {doctor.description}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter className="mt-6">
                    <Button variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConsultation}
                        disabled={loading || !name || !age || !gender || !selectedDoctor}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        {loading ? "Starting..." : "Start Consultation →"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default AddNewSessionDialog;