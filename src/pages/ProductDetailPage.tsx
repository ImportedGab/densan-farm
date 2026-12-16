import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, MessageCircle } from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { InquiryForm } from "@/components/inquiry/InquiryForm";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getPublishedProductById } from "@/services/productService";
import { getFarmSettings } from "@/services/settingsService";
import {
  formatPricePHP,
  getLiveLivestockAge,
  shouldShowPrice,
  type FarmSettings,
  type Product,
} from "@/types/database";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImage(0);

    async function load() {
      try {
        const [prod, farmSettings] = await Promise.all([
          id ? getPublishedProductById(id) : Promise.resolve(null),
          getFarmSettings(),
        ]);
        if (!active) return;
        setProduct(prod);
        setSettings(farmSettings);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <Card className="h-80 animate-pulse bg-sand/40" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-terracotta">
          Not Found
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-ink">
          Listing unavailable
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          This item may have been hidden or sold. Browse our current catalog below.
        </p>
        <Link to="/livestock" className={buttonVariants({ className: "mt-6" })}>
          Browse Full Catalog
        </Link>
      </div>
    );
  }

  const showPrice = shouldShowPrice(product);
  const messengerUrl = settings?.messenger_url?.trim() || "";
  const isUnavailable = product.status === "sold" || product.status === "sold_out";
  const ctaLabel = isUnavailable
    ? product.status === "sold"
      ? "Sold"
      : "Sold Out"
    : !showPrice
    ? "Inquire for Price"
    : product.listing_type === "meat"
    ? "Order Cut Below"
    : "Reserve Below";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14">
      <Link
        to="/livestock"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Photo Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
            {product.images[activeImage] ? (
              <img
                src={product.images[activeImage]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
                Photo · {product.sku}
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-md border cursor-pointer ${
                    activeImage === idx
                      ? "border-forest ring-2 ring-forest/30"
                      : "border-stone-border opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Specs & Actions */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-ink-subtle">
              {product.sku} · {product.category}
            </span>
            <StatusBadge
              status={product.status}
              listingType={product.listing_type}
            />
          </div>

          <div>
            <h1 className="font-serif text-3xl font-medium text-ink">
              {product.name}
            </h1>
            {product.description && (
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {product.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 border-y border-stone-hairline py-4">
            {showPrice && product.price !== null ? (
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Farm Price
                </span>
                <span className="font-mono text-2xl font-semibold text-ink">
                  {formatPricePHP(product.price)}{" "}
                  <span className="text-sm font-normal text-ink-subtle">
                    / {product.unit}
                  </span>
                </span>
              </div>
            ) : (
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Pricing
                </span>
                <span className="font-serif text-2xl italic text-terracotta">
                  Ask for Price
                </span>
              </div>
            )}

            <div className="text-right">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                Available Stock
              </span>
              <span className="font-mono text-base font-semibold text-ink">
                {product.stock_qty > 0
                  ? `${product.stock_qty} ${product.unit}`
                  : "Out of stock"}
              </span>
            </div>
          </div>

          <Card className="p-4">
            {product.listing_type === "livestock" ? (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    Breed
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink">
                    {product.details.breed ?? "—"}
                  </p>
                </div>
                <div className="border-x border-stone-hairline px-2">
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    Age / Est. Wt
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-ink">
                    {[
                      getLiveLivestockAge(product),
                      product.details.weight_kg
                        ? `~${product.details.weight_kg} kg`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    Health
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-forest">
                    {product.details.vaccines ?? "Logged"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    Packaging
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink">
                    {product.details.packaging ?? `1 ${product.unit}`}
                  </p>
                </div>
                <div className="border-x border-stone-hairline px-2">
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    Cold Chain
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink">
                    {product.details.cold_chain ?? "0–4°C"}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-ink-subtle">
                    In Stock
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-medium text-ink">
                    {product.stock_qty} {product.unit}
                  </p>
                </div>
              </div>
            )}
          </Card>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {!isUnavailable && (
              <a
                href="#reserve"
                className={buttonVariants({
                  variant:
                    product.listing_type === "meat" ? "terracotta" : "default",
                  size: "lg",
                })}
              >
                {ctaLabel}
              </a>
            )}

            {messengerUrl && (
              <a
                href={messengerUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <MessageCircle className="h-4 w-4" />
                Message on Facebook
              </a>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Share Link"}
            </button>
          </div>
        </div>
      </div>

      {/* Embedded Pre-filled Inquiry Form */}
      <section id="reserve" className="mt-12 scroll-mt-20 border-t border-stone-hairline pt-10">
        <div className="mb-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Direct Request
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
            {showPrice
              ? product.listing_type === "meat"
                ? `Order ${product.name}`
                : `Reserve ${product.name}`
              : `Inquire for Price — ${product.name}`}
          </h2>
        </div>

        <InquiryForm
          selectedProduct={product}
          defaultType={product.listing_type}
          facebookUrl={settings?.messenger_url}
        />
      </section>
    </div>
  );
}
