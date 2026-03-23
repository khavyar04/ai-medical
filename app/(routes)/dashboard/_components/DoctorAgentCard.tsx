"use client";

import Image from "next/image";

export type DoctorAgent = {
  id: number;
  specialist: string;
  description: string;
  image: string;
  agentPrompt?: string;
  voiceid?: string;
};

type Props = {
  doctorAgent: DoctorAgent;
};

export default function DoctorAgentCard({ doctorAgent }: Props) {
  return (
    <div className="flex flex-col items-center border rounded-2xl shadow p-5 hover:border-blue-500 transition">
      <Image
        src={doctorAgent.image}
        alt={doctorAgent.specialist}
        width={80}
        height={80}
        className="rounded-full mb-3 object-cover"
      />
      <h2 className="font-semibold text-sm">{doctorAgent.specialist}</h2>
      <p className="text-xs text-gray-500 text-center">
        {doctorAgent.description}
      </p>
    </div>
  );
}
