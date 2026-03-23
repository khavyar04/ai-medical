"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { FeatureBentoGrid } from "./_components/FeatureBentoGrid";
import { UserButton, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export default function HeroSectionOne() {
  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-white dark:bg-neutral-950 overflow-hidden">
      <Navbar />

      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Decorative borders */}
      <div className="absolute inset-y-0 left-0 h-full w-px bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute top-0 h-40 w-px bg-gradient-to-b from-transparent via-blue-500 to-transparent" />
      </div>
      <div className="absolute inset-y-0 right-0 h-full w-px bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute h-40 w-px bg-gradient-to-b from-transparent via-blue-500 to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px w-full bg-neutral-200/80 dark:bg-neutral-800/80">
        <div className="absolute mx-auto h-px w-40 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-4 py-24 md:py-36 flex flex-col items-center text-center max-w-5xl mx-auto">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
        >
          <span className="size-2 rounded-full bg-blue-500 animate-pulse" />
          AI-Powered Healthcare
        </motion.div>

        <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-slate-900 md:text-6xl lg:text-7xl dark:text-white">
          {"Revolutionize Patient Care with AI Voice Agents"
            .split(" ")
            .map((word, index) => (
              <motion.span
                key={index}
                initial={{ opacity: 0, filter: "blur(4px)", y: 10 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.08,
                  ease: "easeInOut",
                }}
                className="mr-2 inline-block"
              >
                {word}
              </motion.span>
            ))}
        </h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.8 }}
          className="mx-auto mt-6 max-w-xl text-lg text-neutral-600 dark:text-neutral-400"
        >
          Deliver instant, accurate medical assistance through natural voice
          conversations. Follow-up care available 24/7, around the clock.
        </motion.p>

        {/* Emergency Numbers */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 1 }}
          className="mt-10 w-full max-w-2xl"
        >
          <p className="text-xs uppercase tracking-widest text-neutral-400 mb-4 font-semibold">
            🇮🇳 India Emergency Helplines
          </p>
          <div className="grid grid-cols-3 gap-3">
            {/* Ambulance */}
            <a
              href="tel:108"
              className="group flex flex-col items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 transition-all hover:-translate-y-1 hover:shadow-lg hover:border-red-400 dark:border-red-800 dark:bg-red-950/30"
            >
              <span className="text-3xl">🚑</span>
              <span className="text-2xl font-bold text-red-600 dark:text-red-400">108</span>
              <span className="text-xs font-medium text-red-500 dark:text-red-400">Ambulance</span>
              <span className="text-[11px] text-neutral-500 text-center">Medical emergency & accident response</span>
            </a>

            {/* Police */}
            <a
              href="tel:100"
              className="group flex flex-col items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-4 transition-all hover:-translate-y-1 hover:shadow-lg hover:border-blue-400 dark:border-blue-800 dark:bg-blue-950/30"
            >
              <span className="text-3xl">👮</span>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">100</span>
              <span className="text-xs font-medium text-blue-500 dark:text-blue-400">Police</span>
              <span className="text-[11px] text-neutral-500 text-center">Crime, safety & law enforcement</span>
            </a>

            {/* Fire */}
            <a
              href="tel:101"
              className="group flex flex-col items-center gap-2 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-4 transition-all hover:-translate-y-1 hover:shadow-lg hover:border-orange-400 dark:border-orange-800 dark:bg-orange-950/30"
            >
              <span className="text-3xl">🔥</span>
              <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">101</span>
              <span className="text-xs font-medium text-orange-500 dark:text-orange-400">Fire Brigade</span>
              <span className="text-[11px] text-neutral-500 text-center">Fire accidents & rescue operations</span>
            </a>
          </div>

          {/* Extra helplines row */}
          <div className="grid grid-cols-2 gap-3 mt-3">
            <a
              href="tel:112"
              className="flex items-center gap-3 rounded-2xl border border-purple-200 bg-purple-50 px-5 py-3 transition-all hover:-translate-y-1 hover:shadow-lg dark:border-purple-800 dark:bg-purple-950/30"
            >
              <span className="text-2xl">🆘</span>
              <div className="text-left">
                <p className="text-lg font-bold text-purple-600 dark:text-purple-400">112</p>
                <p className="text-xs font-medium text-purple-500">National Emergency</p>
                <p className="text-[11px] text-neutral-500">All-in-one emergency number</p>
              </div>
            </a>
            <a
              href="tel:1098"
              className="flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-3 transition-all hover:-translate-y-1 hover:shadow-lg dark:border-green-800 dark:bg-green-950/30"
            >
              <span className="text-2xl">🧒</span>
              <div className="text-left">
                <p className="text-lg font-bold text-green-600 dark:text-green-400">1098</p>
                <p className="text-xs font-medium text-green-500">Childline</p>
                <p className="text-[11px] text-neutral-500">Child abuse & welfare helpline</p>
              </div>
            </a>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 1.2 }}
          className="mt-16 grid grid-cols-3 gap-8 border-t border-neutral-200 pt-10 dark:border-neutral-800"
        >
          {[
            { value: "24/7", label: "Always Available" },
            { value: "< 1s", label: "Response Time" },
            { value: "99.9%", label: "Uptime" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white md:text-3xl">
                {stat.value}
              </span>
              <span className="text-sm text-neutral-500 dark:text-neutral-400">
                {stat.label}
              </span>
            </div>
          ))}
        </motion.div>
      </div>

      <FeatureBentoGrid />
    </div>
  );
}

const Navbar = () => {
  const { user } = useUser();

  return (
    <nav className="sticky top-0 z-50 flex w-full items-center justify-between border-b border-neutral-200 bg-white/80 px-6 py-4 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/80">
      <div className="flex items-center gap-2">
        <img
          src="/logo.png"
          alt="CliniDoc Logo"
          className="h-8 w-8 object-contain"
        />
        <h1 className="text-base font-bold md:text-xl">CliniDoc</h1>
      </div>

      {!user ? (
        <div className="flex items-center gap-3">
          <Link href="/sign-in">
            <button className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition hover:text-black dark:text-neutral-400 dark:hover:text-white">
              Sign In
            </button>
          </Link>
          <Link href="/sign-up">
            <button className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200">
              Get Started
            </button>
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <UserButton />
          <Link href="/dashboard">
            <Button>Dashboard</Button>
          </Link>
        </div>
      )}
    </nav>
  );
};