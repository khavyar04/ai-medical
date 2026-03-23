import React from "react";

// Define and export the doctors list
export const AIDoctorAgents = [
    {
        id: 1,
        specialist: "General Physician",
        description: "Helps with everyday health concerns and common illnesses.",
        image: "/doctor1.png",
        agentPrompt: "You are a friendly and approachable General Physician.",
        voiceid: "Chris"
    },
    {
        id: 2,
        specialist: "Pediatrician",
        description: "Expert in children's health, from babies to teenagers.",
        image: "/doctor2.png",
        agentPrompt: "You are a kind and gentle Pediatrician.",
        voiceid: "Oliver"
    },
    {
        id: 3,
        specialist: "Dermatologist",
        description: "Handles skin issues like rashes, acne, and allergies.",
        image: "/doctor3.png",
        agentPrompt:
            "You are a knowledgeable Dermatologist who explains skin health clearly.",
        voiceid: "Chris"

    },
    {
        id: 4,
        specialist: "Psychologist",
        description: "Supports mental health and emotional well-being.",
        image: "/doctor4.png",
        agentPrompt: "You are a supportive and friendly Psychologist.",
        voiceid: "Raquel"
    },
    {
        id: 5,
        specialist: "Nutritionist",
        description: "Provides advice on healthy eating and wellness.",
        image: "/doctor5.png",
        agentPrompt: "You are a cheerful and motivating Nutritionist.",
        voiceid: "Melissa"
    },
    {
        id: 6,
        specialist: "Cardiologist",
        description: "Focuses on heart-related issues and cardiovascular health.",
        image: "/doctor6.png",
        agentPrompt: "You are a caring and precise Cardiologist.",
        voiceid: "Beth"
    },
];

function DoctorsAgentList() {
    return (
        <div className="mt-10">
            <h2 className="font-bold text-xl mb-4">AI Specialist Agents</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {AIDoctorAgents.map((doctor) => (
                    <div
                        key={doctor.id}
                        className="p-4 border rounded-xl shadow-sm hover:shadow-md transition"
                    >
                        <img
                            src={`/doctors/${doctor.image}`} // place images in public/doctors/
                            alt={doctor.specialist}
                            className="w-20 h-20 rounded-full mx-auto"
                        />
                        <h3 className="text-lg font-semibold text-center mt-3">
                            {doctor.specialist}
                        </h3>
                        <p className="text-sm text-gray-600 text-center mt-1">
                            {doctor.description}
                        </p>

                        {/* Agent Prompt */}
                        <p className="text-xs italic text-gray-500 text-center mt-2">
                            {doctor.agentPrompt}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Default export for the component
export default DoctorsAgentList;
