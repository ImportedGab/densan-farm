import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const MEAT_CATEGORIES = ["All", "Beef", "Pork", "Goat", "Poultry"] as const;

const PREVIEW_CUTS = [
  {
    sku: "DF-M01",
    category: "Beef",
    name: "Grass-Fed Ribeye",
    specs: "1 kg pack · Vacuum-sealed",
    price: "₱540",
    unit: "/ kg",
    statusLabel: "Limited",
    badgeVariant: "limited" as const,
  },
  {
    sku: "DF-M02",
    category: "Pork",
    name: "Fresh Pork Belly (Liempo)",
    specs: "1 kg pack · Chilled 0–4°C",
    price: "₱360",
    unit: "/ kg",
    statusLabel: "In Stock",
    badgeVariant: "available" as const,
  },
];

export function MeatsSection() {
  const [activeCut, setActiveCut] = useState<string>("All");

  return (
    <section id="meats" className="scroll-mt-20 border-b border-stone-hairline bg-sand/60 py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Butcher Cuts
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
            Farm Meats &amp; Cuts
          </h2>
        </div>

        {/* Cut Filter Strip */}
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter farm meats by cut">
          {MEAT_CATEGORIES.map((cut) => {
            const active = activeCut === cut;
            return (
              <button
                key={cut}
                type="button"
                onClick={() => setActiveCut(cut)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-terracotta text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                {cut}
              </button>
            );
          })}
        </div>

        {/* Sprint 1 Preview Shell Grid (wired to Supabase in Sprints 2–3) */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PREVIEW_CUTS.filter(
            (item) => activeCut === "All" || item.category === activeCut
          ).map((item) => (
            <Card key={item.sku} className="flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
                <span className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
                  Photo · {item.category} Cut
                </span>
                <Badge variant={item.badgeVariant} className="absolute top-2.5 right-2.5">
                  {item.statusLabel}
                </Badge>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div>
                  <p className="font-mono text-xs text-ink-subtle">
                    {item.sku} · {item.category}
                  </p>
                  <h3 className="mt-0.5 font-serif text-lg font-medium text-ink">{item.name}</h3>
                  <p className="mt-1 font-mono text-xs text-ink-muted">{item.specs}</p>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-stone-hairline pt-3">
                  <span className="font-mono text-base font-semibold text-ink">
                    {item.price}{" "}
                    <span className="text-xs font-normal text-ink-subtle">{item.unit}</span>
                  </span>
                  <a href="#contact">
                    <Button variant="terracotta" size="sm">
                      Order Cut
                    </Button>
                  </a>
                </div>
              </div>
            </Card>
          ))}

          <Card className="flex flex-col items-center justify-center border-dashed bg-cream/60 p-6 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
              Live Butcher Board
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Real-time stock counts &amp; cold-chain notes connect in Sprint 2–3.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
