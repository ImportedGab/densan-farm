import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Card } from "@/components/ui/card";
import type { Product, ProductStatus } from "@/types/database";

const DEFAULT_LIVESTOCK_CATEGORIES = ["Cattle", "Hogs", "Goats", "Poultry"] as const;
const LIVESTOCK_STATUSES: { label: string; value: "all" | ProductStatus }[] = [
  { label: "All", value: "all" },
  { label: "Available", value: "available" },
  { label: "Reserved", value: "reserved" },
  { label: "Sold", value: "sold" },
];

interface LivestockSectionProps {
  products: Product[];
  loading: boolean;
  onOpenOrderModal: (product: Product) => void;
}

export function LivestockSection({
  products,
  loading,
  onOpenOrderModal,
}: LivestockSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeStatus, setActiveStatus] = useState<"all" | ProductStatus>("all");

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = ["All"];
    const add = (c: string) => {
      const clean = c.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    };
    DEFAULT_LIVESTOCK_CATEGORIES.forEach(add);
    products
      .filter((p) => p.listing_type === "livestock")
      .forEach((p) => add(p.category));
    return list;
  }, [products]);

  const filtered = products.filter((item) => {
    if (item.listing_type !== "livestock") return false;
    if (
      activeCategory !== "All" &&
      item.category.toLowerCase() !== activeCategory.toLowerCase()
    ) {
      return false;
    }
    if (activeStatus !== "all" && item.status !== activeStatus) {
      return false;
    }
    return true;
  });

  return (
    <section
      id="livestock"
      className="scroll-mt-20 border-b border-stone-hairline bg-cream py-12 md:py-16"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
              Available Livestock
            </h2>
          </div>

          <Link
            to="/livestock"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:underline"
          >
            View full catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Category & Status Filters */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter livestock by category"
          >
            {categories.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${active
                    ? "bg-forest text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                    }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter livestock by status"
          >
            {LIVESTOCK_STATUSES.map((st) => {
              const active = activeStatus === st.value;
              return (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => setActiveStatus(st.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${active
                    ? "bg-sand text-ink"
                    : "text-ink-muted hover:text-ink"
                    }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Card key={n} className="h-60 sm:h-72 animate-pulse bg-sand/40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="mt-6 border-dashed bg-sand/35 p-8 text-center">
            <p className="text-sm text-ink-muted">
              No livestock listings match this filter right now.
            </p>
          </Card>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
            {filtered.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onOpenOrderModal={onOpenOrderModal}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
