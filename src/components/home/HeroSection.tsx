import { buttonVariants } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="border-b border-stone-hairline bg-cream">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-4 lg:col-span-7">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Family-Run Farm
          </p>
          <h1 className="font-serif text-[clamp(2rem,4.5vw,3.25rem)] font-medium leading-[1.1] tracking-tight text-ink">
            Live animals &amp; fresh cuts,{" "}
            <span className="italic text-forest">straight from our pasture.</span>
          </h1>
          <p className="max-w-md text-base leading-relaxed text-ink-muted">
            Cattle, hogs, goats, and vacuum-sealed meats for farm pickup or local delivery.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a href="#livestock" className={buttonVariants({ size: "lg" })}>
              Browse Stock
            </a>
            <a href="#contact" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Message Farm
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
            <span className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
              Pasture Photo · 4:3
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
