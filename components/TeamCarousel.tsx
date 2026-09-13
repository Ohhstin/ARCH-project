"use client";

import { useState } from "react";
import type { Employee } from "@/lib/cms-data";

interface TeamCarouselProps {
  employees: Employee[];
}

export default function TeamCarousel({ employees }: TeamCarouselProps) {
  const [isPaused, setIsPaused] = useState(false);

  // If there are few employees, repeat them to ensure a seamless infinite loop
  const displayEmployees =
    employees.length > 0
      ? employees.length < 5
        ? [...employees, ...employees, ...employees, ...employees]
        : [...employees, ...employees]
      : [];

  if (displayEmployees.length === 0) return null;

  return (
    <section className="w-full bg-black text-white pt-12 md:pt-16 pb-16 md:pb-24 overflow-hidden relative select-none">
      {/* ── Marquee Track Container (Top) ── */}
      <div
        className="w-full overflow-hidden py-10"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          className="flex items-center gap-6 md:gap-8 w-max transition-transform duration-300"
          style={{
            animation: "marqueeLeft 28s linear infinite",
            animationPlayState: isPaused ? "paused" : "running",
            willChange: "transform",
          }}
        >
          {displayEmployees.map((emp, index) => {
            const formattedIndex = String((index % (employees.length || 1)) + 1).padStart(2, "0");
            const roleText = emp.role && emp.role.length > 0 ? emp.role : `${formattedIndex}. ARCHITECT`;
            const nameText = emp.name && emp.name.length > 0 && emp.name !== "Member" ? emp.name : "Name of the person";
            const locationText = emp.bio && emp.bio.length > 0 ? emp.bio : "India";

            return (
              <div
                key={`${emp.id}-${index}`}
                className="group relative flex flex-col items-start cursor-pointer transition-all duration-300 ease-out hover:z-30 hover:scale-115 md:hover:scale-120"
                style={{
                  width: "clamp(180px, 22vw, 240px)",
                }}
              >
                {/* ── Role ON TOP of the image (Reveals on Hover) ── */}
                <div className="w-full h-7 flex items-end pb-1.5 transition-all duration-300">
                  <span className="font-mono text-[10px] md:text-xs text-white uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300 truncate">
                    {roleText}
                  </span>
                </div>

                {/* ── Image Container (Placeholder Box) ── */}
                <div className="relative w-full aspect-[3/4] bg-[#d5d5d5] overflow-hidden transition-all duration-300 group-hover:bg-[#e2e2e2] group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.8)]">
                  {/* Clean light gray placeholder box */}
                </div>

                {/* ── Name and Location UNDER the image (Reveals on Hover) ── */}
                <div className="w-full pt-2 flex flex-col items-start opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <h3 className="font-mono text-xs md:text-sm font-bold text-white uppercase tracking-wider leading-tight">
                    {nameText}
                  </h3>
                  <p className="font-mono text-[10px] md:text-xs text-neutral-400 uppercase tracking-widest mt-0.5">
                    {locationText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Section Title at Bottom Left (Aligned with END Design) ── */}
      <div className="w-full px-4 md:px-8 mt-8 md:mt-12">
        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white font-mono leading-none">
          Our Experts
        </h2>
      </div>

      {/* ── Continuous Marquee Keyframes ── */}
      <style>{`
        @keyframes marqueeLeft {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </section>
  );
}
