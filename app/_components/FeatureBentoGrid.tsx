"use client";
import { cn } from "@/lib/utils";
import React from "react";
import { motion } from "motion/react";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import {
  IconLungs,
  IconBone,
  IconMapPin,
  IconFileText,
  IconStethoscope,
} from "@tabler/icons-react";

export function FeatureBentoGrid() {
  return (
    <BentoGrid className="max-w-4xl mx-auto md:auto-rows-[20rem] my-10">
      {items.map((item, i) => (
        <BentoGridItem
          key={i}
          title={item.title}
          description={item.description}
          header={item.header}
          className={cn("[&>p:text-lg]", item.className)}
          icon={item.icon}
        />
      ))}
    </BentoGrid>
  );
}

// Pulmo Analysis - animated waveform / x-ray vibe
const SkeletonPulmo = () => {
  const bars = [40, 70, 55, 90, 60, 80, 45, 75, 50, 85];
  return (
    <motion.div
      initial="initial"
      whileHover="animate"
      className="flex flex-1 w-full h-full min-h-[6rem] bg-gradient-to-br from-blue-50 to-slate-100 dark:from-blue-950/30 dark:to-slate-900 rounded-xl items-end justify-center gap-1 px-4 pb-4"
    >
      {bars.map((h, i) => (
        <motion.div
          key={i}
          initial={{ height: `${h * 0.4}%` }}
          whileHover={{ height: `${h}%` }}
          animate={{
            height: [`${h * 0.4}%`, `${h}%`, `${h * 0.4}%`],
            transition: { duration: 1.5, repeat: Infinity, delay: i * 0.1 },
          }}
          className="w-3 rounded-t-sm bg-blue-400 dark:bg-blue-500 opacity-80"
        />
      ))}
    </motion.div>
  );
};

// Ortho Analysis - bone scan grid animation
const SkeletonOrtho = () => {
  const variants = {
    initial: { opacity: 0.4, scale: 0.95 },
    animate: { opacity: 1, scale: 1, transition: { duration: 0.4 } },
  };
  return (
    <motion.div
      initial="initial"
      whileHover="animate"
      className="flex flex-1 w-full h-full min-h-[6rem] bg-gradient-to-br from-violet-50 to-purple-100 dark:from-violet-950/30 dark:to-purple-900/20 rounded-xl items-center justify-center"
    >
      <motion.div variants={variants} className="grid grid-cols-3 gap-2 p-4">
        {Array.from({ length: 9 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0.3 }}
            animate={{
              opacity: [0.3, 1, 0.3],
              transition: { duration: 2, repeat: Infinity, delay: i * 0.2 },
            }}
            className={cn(
              "h-8 w-8 rounded-md",
              i === 4
                ? "bg-violet-500"
                : i % 2 === 0
                ? "bg-violet-300 dark:bg-violet-700"
                : "bg-violet-200 dark:bg-violet-800"
            )}
          />
        ))}
      </motion.div>
    </motion.div>
  );
};

// Nearby Pharmacies - animated pin drop
const SkeletonPharmacy = () => {
  return (
    <motion.div
      initial="initial"
      whileHover="animate"
      className="flex flex-1 w-full h-full min-h-[6rem] bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-950/30 dark:to-emerald-900/20 rounded-xl items-center justify-center relative overflow-hidden"
    >
      {/* Map grid lines */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      {[
        { top: "30%", left: "25%", delay: 0 },
        { top: "55%", left: "55%", delay: 0.3 },
        { top: "40%", left: "70%", delay: 0.6 },
      ].map((pin, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ top: pin.top, left: pin.left }}
          animate={{
            y: [0, -6, 0],
            transition: { duration: 1.2, repeat: Infinity, delay: pin.delay },
          }}
        >
          <div className="h-4 w-4 rounded-full bg-green-500 border-2 border-white shadow-md" />
        </motion.div>
      ))}
    </motion.div>
  );
};

// Document Parser - animated lines of text being "scanned"
const SkeletonDocParser = () => {
  const lines = [100, 80, 90, 60, 85, 70];
  return (
    <motion.div
      initial="initial"
      whileHover="animate"
      className="flex flex-1 w-full h-full min-h-[6rem] bg-gradient-to-br from-amber-50 to-orange-100 dark:from-amber-950/30 dark:to-orange-900/20 rounded-xl flex-col justify-center gap-2 px-6 py-4"
    >
      {lines.map((w, i) => (
        <motion.div
          key={i}
          initial={{ width: 0 }}
          animate={{
            width: `${w}%`,
            transition: { duration: 0.6, delay: i * 0.15, ease: "easeOut" },
          }}
          whileHover={{
            backgroundColor: "#f59e0b",
            transition: { duration: 0.2 },
          }}
          className="h-2.5 rounded-full bg-amber-300 dark:bg-amber-700"
        />
      ))}
    </motion.div>
  );
};

// AI Specialist Doctors - specialist cards
const SkeletonDoctors = () => {
  const specialists = [
    { name: "General", color: "from-blue-400 to-blue-600", initial: "GP" },
    { name: "Cardio", color: "from-red-400 to-red-600", initial: "CA" },
    { name: "Derma", color: "from-pink-400 to-pink-600", initial: "DE" },
    { name: "Ortho", color: "from-violet-400 to-violet-600", initial: "OR" },
  ];
  const first = { initial: { x: 20, rotate: -5 }, hover: { x: 0, rotate: 0 } };
  const last = { initial: { x: -20, rotate: 5 }, hover: { x: 0, rotate: 0 } };

  return (
    <motion.div
      initial="initial"
      whileHover="hover"
      className="flex flex-1 w-full h-full min-h-[6rem] bg-dot-black/[0.1] dark:bg-dot-white/[0.1] flex-row gap-2 items-center justify-center"
    >
      {specialists.map((s, i) => (
        <motion.div
          key={i}
          variants={i === 0 ? first : i === specialists.length - 1 ? last : {}}
          className="flex flex-col items-center gap-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-2xl p-3 shadow-sm"
        >
          <div
            className={cn(
              "h-10 w-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold",
              s.color
            )}
          >
            {s.initial}
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
            {s.name}
          </p>
        </motion.div>
      ))}
    </motion.div>
  );
};

const items = [
  {
    title: "Pulmo Analysis",
    description: (
      <span className="text-sm">
        AI-powered chest X-ray diagnosis to detect pulmonary conditions instantly.
      </span>
    ),
    header: <SkeletonPulmo />,
    className: "md:col-span-1",
    icon: <IconLungs className="h-4 w-4 text-blue-500" />,
  },
  {
    title: "Ortho Analysis",
    description: (
      <span className="text-sm">
        AI-powered bone fracture detection and orthopedic assessment.
      </span>
    ),
    header: <SkeletonOrtho />,
    className: "md:col-span-1",
    icon: <IconBone className="h-4 w-4 text-violet-500" />,
  },
  {
    title: "Nearby Pharmacies",
    description: (
      <span className="text-sm">
        Find pharmacies near you with location tracking and direct call support.
      </span>
    ),
    header: <SkeletonPharmacy />,
    className: "md:col-span-1",
    icon: <IconMapPin className="h-4 w-4 text-green-500" />,
  },
  {
    title: "AI Specialist Doctors",
    description: (
      <span className="text-sm">
        Consult with AI specialists — General Practitioner, Cardiologist, Dermatologist, Pediatrician, and Orthopedist — available 24/7.
      </span>
    ),
    header: <SkeletonDoctors />,
    className: "md:col-span-2",
    icon: <IconStethoscope className="h-4 w-4 text-red-500" />,
  },
  {
    title: "Document Parser",
    description: (
      <span className="text-sm">
        Extract and analyze text from prescriptions, lab reports, and medical documents.
      </span>
    ),
    header: <SkeletonDocParser />,
    className: "md:col-span-1",
    icon: <IconFileText className="h-4 w-4 text-amber-500" />,
  },
];