import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductQuickModal } from "@/components/catalog/ProductQuickModal";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listPublishedProducts } from "@/services/productService";
import { getFarmSettings } from "@/services/settingsService";
import type { FarmSettings, ListingType, Product, ProductStatus } from "@/types/database";

const TYPE_TABS: { label: string; value: "all" | ListingType }[] = [
  { label: "All Stock", value: "all" },
  { label: "Live Animals", value: "livestock" },
  { label: "Farm Meats", value: "meat" },
];

const STATUS_FILTERS: { label: string; value: "all" | ProductStatus }[] = [
  { label: "All Statuses", value: "all" },
  { label: "Available / In Stock", value: "available" },
  { label: "Reserved", value: "reserved" },
  { label: "Limited", value: "low_stock" },
  { label: "Sold / Sold Out", value: "sold" },
];

export function LivestockCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderModalProduct, setOrderModalProduct] = useState<Product | null>(
    null
  );
  const [listingType, setListingType] = useState<"all" | ListingType>("all");
  const [category, setCategory] = useState<string>("All");
  const [status, setStatus] = useState<"all" | ProductStatus>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([listPublishedProducts(), getFarmSettings()])
      .then(([data, farmSettings]) => {
        if (!active) return;
        setProducts(data);
        setSettings(farmSettings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const pool =
      listingType === "all"
        ? products
        : products.filter((p) => p.listing_type === listingType);
    const unique = Array.from(new Set(pool.map((p) => p.category)));
    return ["All", ...unique];
  }, [products, listingType]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((item) => {
      if (listingType !== "all" && item.listing_type !== listingType) {
        return false;
      }
      if (
        category !== "All" &&
        item.category.toLowerCase() !== category.toLowerCase()
      ) {
        return false;
      }
      if (status !== "all") {
        if (status === "sold") {
          if (item.status !== "sold" && item.status !== "sold_out") return false;
        } else if (item.status !== status) {
          return false;
        }
      }
      if (q) {
        const hay = `${item.sku} ${item.name} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, listingType, category, status, search]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-10 sm:px-6 md:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Full Catalog
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Live Animals &amp; Farm Meats
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-muted">
            Filter cattle, hogs, goats, poultry, and vacuum-sealed butcher cuts updated from our barn.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or name..."
            aria-label="Search catalog"
            className="pl-9"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 space-y-3 border-y border-stone-hairline py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setListingType(tab.value);
                  setCategory("All");
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  listingType === tab.value
                    ? "bg-forest text-cream"
                    : "border border-stone-border bg-card text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatus(st.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  status === st.value
                    ? "bg-sand text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                category === cat
                  ? "bg-terracotta text-cream"
                  : "border border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <Card key={n} className="h-60 sm:h-72 animate-pulse bg-sand/40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="mt-8 border-dashed bg-sand/40 p-10 text-center">
          <p className="font-serif text-lg text-ink">No matching items found</p>
          <p className="mt-1 text-sm text-ink-muted">
            Try clearing your search or switching category filters.
          </p>
        </Card>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-5">
          {filtered.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              onOpenOrderModal={setOrderModalProduct}
            />
          ))}
        </div>
      )}

      <ProductQuickModal
        product={orderModalProduct}
        settings={settings}
        onClose={() => setOrderModalProduct(null)}
      />
    </div>
  );
}
