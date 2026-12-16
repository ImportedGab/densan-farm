import { ArrowRight, ShieldCheck, Sprout, ThermometerSnowflake } from "lucide-react";

const HERO_BACKGROUND_IMAGE = "/hero-farm.jpg";

function CornerFilletBottomRight({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={`pointer-events-none h-7 w-7 shrink-0 fill-cream overflow-visible ${className}`}
    >
      <path d="M 29 29 L 29 0 L 28 0 A 28 28 0 0 1 0 28 L 0 29 Z" />
    </svg>
  );
}

export function HeroSection() {
  return (
    <section className="relative w-full overflow-hidden border-b border-stone-hairline bg-[#142016]">
      {/* Back Layer (z-0): Full-width horizontal background image */}
      <picture>
        <source srcSet="/hero-farm.webp" type="image/webp" />
        <img
          src={HERO_BACKGROUND_IMAGE}
          alt="Densan Farm nipa hut, treehouse, and lush green fields"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 z-0 h-full w-full object-cover object-center"
        />
      </picture>

      {/* Contrast Scrim Layer (z-10): Ensures crisp readability while keeping the farm view bright */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0F1B11]/88 via-[#101D12]/62 to-[#0F1B11]/35 lg:bg-gradient-to-r lg:from-[#0F1B11]/86 lg:via-[#122014]/58 lg:to-[#0F1B11]/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#0F1B11]/45 via-transparent to-transparent"
      />

      {/* Front Layer (z-20): Foreground Editorial Typography & CTAs */}
      <div className="relative z-20 mx-auto flex min-h-[440px] max-w-6xl flex-col justify-center px-4 py-14 sm:min-h-[500px] sm:px-6 md:py-20 lg:min-h-[560px]">
        <div className="max-w-xl space-y-5">
          <h1
            className="font-serif text-[clamp(2.25rem,5vw,3.75rem)] font-medium leading-[1.08] tracking-tight text-cream"
            style={{ textShadow: "0 2px 18px rgba(10, 18, 11, 0.45)" }}
          >
            Live Animals &amp; Fresh Farm Cuts,{" "}
            <span className="italic text-[#F2DFBA]">From Our Pasture.</span>
          </h1>

          <p
            className="max-w-md text-base leading-relaxed text-[#EFECE4] sm:text-[17px]"
            style={{ textShadow: "0 1px 10px rgba(10, 18, 11, 0.5)" }}
          >
            Cattle, hogs, goats, and vacuum-sealed chilled meats raised with
            honest daily care—ready for farm pickup or local delivery.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="#livestock"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-medium text-cream shadow-md ring-1 ring-cream/20 transition-colors hover:bg-[#255528]"
            >
              Browse Stock
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center rounded-full border border-cream/65 bg-ink/35 px-5 py-3 text-sm font-medium text-cream backdrop-blur-sm transition-colors hover:bg-cream/20"
            >
              Message Farm
            </a>
          </div>
        </div>
      </div>

      {/* Seamless Bottom-Right Cream Cutout Badge (Desktop/Tablet) */}
      <div className="absolute right-0 bottom-0 z-20 hidden items-center gap-3 rounded-tl-[26px] bg-cream pt-3 pr-5 pb-2.5 pl-5 sm:flex">
        <CornerFilletBottomRight className="absolute -top-7 right-0" />
        <CornerFilletBottomRight className="absolute bottom-0 -left-7" />

        <div className="flex -space-x-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-cream bg-sand text-forest">
            <Sprout className="h-3.5 w-3.5" />
          </span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-cream bg-[#E6F0E7] text-forest">
            <ShieldCheck className="h-3.5 w-3.5" />
          </span>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-cream bg-[#FDF0E6] text-terracotta">
            <ThermometerSnowflake className="h-3.5 w-3.5" />
          </span>
        </div>

        <div>
          <p className="font-mono text-xs font-semibold leading-tight text-ink">
            Direct Farm
          </p>
          <p className="text-[11px] leading-tight text-ink-muted">
            Pickup &amp; Delivery
          </p>
        </div>
      </div>
    </section>
  );
}
