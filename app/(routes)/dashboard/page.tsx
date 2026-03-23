"use client";
import React, { useState } from "react";
import HistoryList from "./_components/HistoryList";
import { Button } from "@/components/ui/button";
import DoctorsAgentList from "./_components/DoctorsAgentList";
import AddNewSessionDialog from "./_components/AddNewSessionDialog";
import Link from "next/link";
import { FileImage, Bone, MapPin, FileText } from "lucide-react";

function Dashboard() {
    const [openDialog, setOpenDialog] = useState(false);

    const features = [
        {
            title: "Pulmo analysis",
            description: "AI-powered chest X-ray diagnosis",
            icon: FileImage,
            href: "/xray-analysis",
            color: "blue"
        },
        {
            title: "Ortho Analysis",
            description: "AI-powered bone fracture analysis",
            icon: Bone,
            href: "/fracture-analysis",
            color: "purple"
        },
        {
            title: "Nearby Pharmacies",
            description: "Find pharmacies near you with location & call",
            icon: MapPin,
            href: "/nearby-pharmacies",
            color: "red"
        },
        {
            title: "Document Parser",
            description: "Extract text from prescriptions & lab reports",
            icon: FileText,
            href: "/document-parser",
            color: "green"
        }
    ];

    return (
        <div className="p-6 space-y-8">
            <div className="flex justify-between items-center">
                <h2 className="font-bold text-2xl">My Dashboard</h2>
                <Button onClick={() => setOpenDialog(true)}>
                    + Start a Consultation
                </Button>
            </div>

            {/* Feature Cards Grid */}
            <div>
                <h3 className="font-semibold text-lg mb-4 text-gray-700">
                    AI Medical Tools
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {features.map((feature) => {
                        const Icon = feature.icon;
                        const colorClasses: Record<string, string> = {
                            blue: "bg-blue-100 text-blue-600 hover:border-blue-500",
                            green: "bg-green-100 text-green-600 hover:border-green-500",
                            purple: "bg-purple-100 text-purple-600 hover:border-purple-500",
                            red: "bg-red-100 text-red-600 hover:border-red-500"
                        };

                        return (
                            <Link key={feature.title} href={feature.href}>
                                <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-all cursor-pointer border-2 border-transparent hover:border-current">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-3 ${colorClasses[feature.color]}`}>
                                        <Icon className="w-6 h-6" />
                                    </div>
                                    <h4 className="font-semibold text-gray-800 mb-1">
                                        {feature.title}
                                    </h4>
                                    <p className="text-sm text-gray-600">
                                        {feature.description}
                                    </p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>

            <HistoryList />
            <DoctorsAgentList />

            <AddNewSessionDialog
                open={openDialog}
                onClose={() => setOpenDialog(false)}
            />
        </div>
    );
}

export default Dashboard;