import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Sprout, ThermometerSnowflake } from "lucide-react";

const STANDARDS = [
  {
    icon: Sprout,
    eyebrow: "Pasture-Raised",
    title: "Honest Daily Care",
    description:
      "Clean pens, rotational grazing, and balanced feed with zero shortcuts from birth to market.",
  },
  {
    icon: ShieldCheck,
    eyebrow: "Health Transparency",
    title: "Vaccination & Deworming Logs",
    description:
      "Every live animal batch carries recorded health milestones you can review before reserving.",
  },
  {
    icon: ThermometerSnowflake,
    eyebrow: "Cold-Chain Handling",
    title: "Vacuum-Sealed Fresh Cuts",
    description:
      "Meats are portioned cleanly, vacuum-packed, and held chilled at 0–4°C until pickup or delivery.",
  },
];

export function FarmStorySection() {
  return (
    <section className="border-b border-stone-hairline bg-cream py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
              Our Standards
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
              Raised by our family, shared with yours
            </h2>
          </div>

          <Link
            to="/about"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
          >
            Read our farm story
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STANDARDS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-lg border border-stone-border bg-card p-6"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-sand text-forest">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subtle">
                  {item.eyebrow}
                </p>
                <h3 className="mt-1 font-serif text-xl font-medium text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
