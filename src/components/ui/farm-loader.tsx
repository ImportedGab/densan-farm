import { useState } from "react";
import { isSlowConnection, prefersReducedMotion } from "@/lib/network";

interface FarmLoaderProps {
  label?: string;
  sublabel?: string;
}

export function FarmLoader({
  label = "Loading admin portal",
  sublabel = "Densan Farm · Preparing dashboard",
}: FarmLoaderProps) {
  const [useStaticPoster] = useState(
    () => isSlowConnection() || prefersReducedMotion()
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-cream px-5 text-center"
    >
      <div className="w-full max-w-[360px] overflow-hidden rounded-2xl border border-stone-border bg-sand shadow-md sm:max-w-[520px] lg:max-w-[640px]">
        {useStaticPoster ? (
          <img
            src="/loading-crossing-poster.webp"
            alt="Densan Farm animals crossing the road"
            decoding="async"
            className="block aspect-video w-full object-cover"
          />
        ) : (
          <video
            src="/loading-crossing.mp4"
            poster="/loading-crossing-poster.webp"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label="Densan Farm animals crossing the road animation"
            className="block aspect-video w-full object-cover"
          />
        )}
      </div>

      <div className="mt-5 space-y-1.5">
        <p className="inline-flex items-baseline gap-1 font-serif text-2xl font-medium tracking-tight text-forest sm:text-[28px]">
          <span>{label}</span>
          <span
            aria-hidden="true"
            className="inline-flex gap-0.5 text-terracotta"
          >
            <span className="animate-bounce [animation-delay:0ms]">.</span>
            <span className="animate-bounce [animation-delay:150ms]">.</span>
            <span className="animate-bounce [animation-delay:300ms]">.</span>
          </span>
        </p>
        {sublabel && (
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-subtle">
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}
