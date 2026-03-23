"use client";

import React from "react";
import DoctorAgentCard, { DoctorAgent } from "./DoctorAgentCard";

const AIDoctorAgents: DoctorAgent[] = [
    {
        id: 1,
        specialist: "General Practitioner",
        description: "Helps with everyday health issues and general medical advice.",
        image: "/doctor1.png",
        voiceid: "Chris",
    },
    {
        id: 2,
        specialist: "Cardiologist",
        description: "Heart and cardiovascular system specialist.",
        image: "/doctor2.png",
        voiceid: "Rachel",
    },
    {
        id: 3,
        specialist: "Dermatologist",
        description: "Skin, hair, and nail care specialist.",
        image: "/doctor3.png",
        voiceid: "Sarah",
    },
    {
        id: 4,
        specialist: "Pediatrician",
        description: "Children's health and development specialist.",
        image: "/doctor4.png",
        voiceid: "Emily",
    },
    {
        id: 5,
        specialist: "Orthopedist",
        description: "Bone, joint, and muscle specialist.",
        image: "/doctor5.png",
        voiceid: "Michael",
    },



];

function DoctorsAgentList() {
    return (
        <div className="mt-10">
            <h2 className="font-bold text-xl mb-4">AI Specialist Doctors</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8">
                {AIDoctorAgents.map((doctor) => (
                    <DoctorAgentCard key={doctor.id} doctorAgent={doctor} />
                ))}
            </div>
        </div>
    );
}

export default DoctorsAgentList;
