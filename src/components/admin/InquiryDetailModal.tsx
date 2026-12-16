import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  PackageCheck,
  Pencil,
  Phone,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { copyTextToClipboard, formatOrderSummary } from "@/lib/utils";
import {
  calculateEstimatedTotal,
  formatPricePHP,
  getLiveLivestockAge,
  getReservationExpiryInfo,
  shouldShowPrice,
  type Inquiry,
  type InquiryStatus,
  type Product,
  type ProductStatus,
} from "@/types/database";

const STATUS_STEPS: InquiryStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "closed",
];

function statusBadgeVariant(
  status: InquiryStatus
): "available" | "limited" | "sold" {
  if (status === "confirmed") return "available";
  if (status === "new" || status === "contacted") return "limited";
  return "sold";
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface InquiryDetailModalProps {
  inquiry: Inquiry | null;
  product?: Product;
  busy?: boolean;
  reservationExpiryHours?: number;
  feedbackMsg?: string | null;
  errorMsg?: string | null;
  onClose: () => void;
  onStatusChange: (inquiry: Inquiry, nextStatus: InquiryStatus) => Promise<void>;
  onConfirmAndDeduct: (inquiry: Inquiry) => Promise<void>;
  onLivestockStatusChange?: (
    inquiry: Inquiry,
    product: Product,
    nextStatus: Extract<ProductStatus, "available" | "reserved" | "sold">
  ) => Promise<void>;
  onConfirmAndReserve?: (inquiry: Inquiry, product: Product) => Promise<void>;
  onEditProduct?: (product: Product) => void;
}

export function InquiryDetailModal({
  inquiry,
  product,
  busy = false,
  reservationExpiryHours = 48,
  feedbackMsg = null,
  errorMsg = null,
  onClose,
  onStatusChange,
  onConfirmAndDeduct,
  onLivestockStatusChange,
  onConfirmAndReserve,
  onEditProduct,
}: InquiryDetailModalProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setActivePhotoIndex(0);
    setCopiedSummary(false);
  }, [inquiry?.id]);

  useEffect(() => {
    if (!inquiry) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [inquiry, onClose]);

  if (!inquiry) return null;

  const images = product?.images ?? [];
  const safeIdx = Math.min(activePhotoIndex, Math.max(0, images.length - 1));
  const currentImage = images[safeIdx];

  const phoneDigits = inquiry.contact_info.replace(/[^\d+]/g, "");
  const showPrice = product ? shouldShowPrice(product) : false;

  const canDeductMeatStock =
    inquiry.status !== "confirmed" &&
    inquiry.status !== "closed" &&
    Boolean(inquiry.product_id) &&
    (inquiry.inquiry_type === "meat" || product?.listing_type === "meat");

  const isLinkedLivestock = Boolean(product && product.listing_type === "livestock");
  const canConfirmAndReserve =
    isLinkedLivestock &&
    product !== undefined &&
    inquiry.status !== "closed" &&
    (inquiry.status !== "confirmed" || product.status === "available");

  const requestedQty = inquiry.requested_qty ?? 1;
  const estimatedTotal = calculateEstimatedTotal(product, requestedQty, {
    ignoreVisibility: true,
  });
  const exceedsStock =
    product !== undefined &&
    requestedQty > product.stock_qty &&
    inquiry.status !== "closed";

  const specs: Array<{ label: string; value: string }> = [];
  if (product) {
    if (product.listing_type === "livestock") {
      if (product.details.breed)
        specs.push({ label: "Breed", value: String(product.details.breed) });
      const liveAge = getLiveLivestockAge(product);
      if (liveAge)
        specs.push({ label: "Age", value: liveAge });
      if (product.details.weight_kg)
        specs.push({
          label: "Est. Weight",
          value: `~${product.details.weight_kg} kg`,
        });
      if (product.details.vaccines)
        specs.push({
          label: "Health / Vaccines",
          value: String(product.details.vaccines),
        });
    } else {
      if (product.details.cut_type)
        specs.push({ label: "Cut", value: String(product.details.cut_type) });
      if (product.details.packaging)
        specs.push({
          label: "Packaging",
          value: String(product.details.packaging),
        });
      if (product.details.cold_chain)
        specs.push({
          label: "Handling",
          value: String(product.details.cold_chain),
        });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 backdrop-blur-[2px] lg:items-center lg:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-detail-title"
      onClick={onClose}
    >
      <div
        className="relative flex h-[92dvh] max-h-[92dvh] w-full max-w-[1120px] flex-col overflow-hidden rounded-t-2xl border border-stone-border bg-card shadow-2xl lg:h-[min(860px,90dvh)] lg:flex-row lg:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* LEFT PANE: Read-Only Product Photo Stage */}
        <div className="relative flex h-[24dvh] min-h-[160px] max-h-[210px] w-full shrink-0 flex-col bg-[#161816] lg:h-full lg:max-h-none lg:flex-1">
          {currentImage && (
            <img
              src={currentImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
            />
          )}

          {/* Top Bar: Close Button + Photo Counter */}
          <div className="relative z-10 flex items-center justify-between p-3 sm:p-4">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inquiry details"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {images.length > 0 && (
              <span className="rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] text-white/90 backdrop-blur-sm">
                {safeIdx + 1} / {images.length}
              </span>
            )}
          </div>

          {/* Center Photo */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-12 pb-3">
            {currentImage ? (
              <img
                src={currentImage}
                alt={product?.name ?? inquiry.product_snapshot}
                className="max-h-full max-w-full rounded-md object-contain shadow-lg"
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 px-8 py-10 text-center">
                <span className="font-mono text-xs tracking-wider uppercase text-white/60">
                  {product
                    ? `${product.sku} · ${product.category}`
                    : inquiry.inquiry_type === "general"
                      ? "General Inquiry"
                      : inquiry.inquiry_type}
                </span>
                <p className="mt-2 font-serif text-base text-white/85">
                  {product
                    ? "No photo uploaded for this listing"
                    : inquiry.product_snapshot || "No linked listing"}
                </p>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIndex((i) =>
                      i === 0 ? images.length - 1 : i - 1
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIndex((i) =>
                      i === images.length - 1 ? 0 : i + 1
                    )
                  }
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="relative z-10 hidden items-center justify-center gap-2 overflow-x-auto px-4 pb-2.5 sm:flex lg:pb-3.5">
              {images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-9 w-9 shrink-0 overflow-hidden rounded-md border-2 transition-all cursor-pointer lg:h-11 lg:w-11 ${
                    idx === safeIdx
                      ? "border-cream opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  }`}
                >
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT PANE: Scrollable Read-Only Inquiry Details */}
        <div className="flex min-h-0 flex-1 flex-col bg-card lg:w-[440px] lg:max-w-[440px] lg:flex-none lg:border-l lg:border-stone-hairline">
          {/* Header */}
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-stone-hairline px-4 py-3 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                  Inquiry Details
                </span>
                <Badge
                  variant={statusBadgeVariant(inquiry.status)}
                  className="capitalize"
                >
                  {inquiry.status}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {inquiry.fulfillment_method === "delivery"
                    ? "Local Delivery"
                    : "Farm Pickup"}
                </Badge>
              </div>
              <h2
                id="inquiry-detail-title"
                className="mt-1 font-serif text-xl font-medium text-ink truncate"
              >
                {inquiry.buyer_name}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                Received {formatDateTime(inquiry.created_at)}
              </p>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 pb-6 sm:px-5 sm:py-4 sm:pb-6 space-y-5">
            {feedbackMsg && (
              <p className="rounded-md border border-[#C5DBC7] bg-[#E6F0E7] px-3 py-2 text-xs font-medium text-forest">
                {feedbackMsg}
              </p>
            )}
            {errorMsg && (
              <p className="rounded-md border border-[#EDCCA9] bg-[#FDF0E6] px-3 py-2 text-xs font-medium text-[#A8531B]">
                {errorMsg}
              </p>
            )}
            {/* Buyer Contact & Message */}
            <section className="space-y-2.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                Buyer Information
              </h3>
              <div className="rounded-lg border border-stone-hairline bg-cream/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">Contact</span>
                  {phoneDigits.length >= 7 ? (
                    <a
                      href={`tel:${phoneDigits}`}
                      className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-forest hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {inquiry.contact_info}
                    </a>
                  ) : (
                    <span className="font-mono text-sm font-medium text-ink">
                      {inquiry.contact_info}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">Fulfillment</span>
                  <span className="text-xs font-medium text-ink">
                    {inquiry.fulfillment_method === "delivery"
                      ? "Local Delivery"
                      : "Farm Pickup"}
                  </span>
                </div>

                {inquiry.fulfillment_method === "delivery" &&
                  inquiry.delivery_address && (
                    <div className="flex items-start gap-2 rounded-md border border-stone-hairline bg-sand/50 p-2.5 text-xs text-ink">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                      <div>
                        <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                          Delivery Address
                        </span>
                        <span className="font-medium">
                          {inquiry.delivery_address}
                        </span>
                      </div>
                    </div>
                  )}

                {inquiry.message && (
                  <div className="border-t border-stone-hairline pt-2.5">
                    <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                      Buyer Note
                    </span>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      &ldquo;{inquiry.message}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Inquired Item Summary */}
            <section className="space-y-2.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                Inquired Item
              </h3>

              <div className="rounded-lg border border-stone-hairline bg-card p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {product && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] uppercase text-ink-subtle">
                          {product.sku} · {product.category}
                        </span>
                        <StatusBadge
                          status={product.status}
                          listingType={product.listing_type}
                        />
                      </div>
                    )}
                    <p className="mt-0.5 font-serif text-base font-medium text-ink">
                      {product?.name ?? (inquiry.product_snapshot || "General Inquiry")}
                    </p>
                    {product && (
                      <p className="mt-0.5 text-sm">
                        {showPrice && product.price !== null ? (
                          <>
                            <span className="font-mono font-semibold text-ink">
                              {formatPricePHP(product.price)}
                            </span>
                            <span className="font-mono text-xs text-ink-subtle">
                              {" "}
                              / {product.unit}
                            </span>
                          </>
                        ) : (
                          <span className="font-serif italic text-terracotta">
                            Ask for Price
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                {/* Requested Qty vs Current Stock */}
                <div className="grid grid-cols-2 gap-2 rounded-md bg-cream/80 p-2.5 border border-stone-hairline">
                  <div>
                    <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                      Requested Qty
                    </span>
                    <span className="font-mono text-sm font-semibold text-ink">
                      {requestedQty} {product?.unit ?? "unit(s)"}
                    </span>
                  </div>
                  {product && (
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                        Current Stock
                      </span>
                      <span className="font-mono text-sm font-semibold text-ink">
                        {product.stock_qty} {product.unit}
                      </span>
                    </div>
                  )}
                </div>

                {/* Estimated Order Total Breakdown */}
                <div className="rounded-md border border-[#C5DBC7] bg-[#E6F0E7]/65 px-3 py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
                      Estimated Total
                    </span>
                    {estimatedTotal !== null ? (
                      <span className="font-mono text-base font-semibold text-forest">
                        {formatPricePHP(estimatedTotal)}
                      </span>
                    ) : (
                      <span className="font-serif text-sm italic text-terracotta">
                        Quote needed
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    {estimatedTotal !== null && product && product.price !== null
                      ? `${formatPricePHP(product.price)} × ${requestedQty} ${product.unit}${
                          !showPrice ? " (hidden price)" : ""
                        } · Excludes delivery or live-weight adjustments`
                      : "Listing has no set price — confirm quote directly with buyer."}
                  </p>
                </div>

                {exceedsStock && product && (
                  <div className="flex items-start gap-2 rounded-md border border-[#EDCCA9] bg-[#FDF0E6] px-3 py-2 text-xs text-[#8C4516]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-terracotta" />
                    <span>
                      Buyer requested{" "}
                      <strong className="font-mono">
                        {requestedQty} {product.unit}
                      </strong>
                      , which exceeds the current listed stock (
                      <strong className="font-mono">
                        {product.stock_qty} {product.unit}
                      </strong>
                      ).
                    </span>
                  </div>
                )}

                {specs.length > 0 && (
                  <dl className="divide-y divide-stone-hairline border-t border-stone-hairline pt-2 text-xs">
                    {specs.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-baseline justify-between gap-3 py-1.5"
                      >
                        <dt className="text-ink-muted">{item.label}</dt>
                        <dd className="text-right font-mono font-medium text-ink">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </section>

            {/* Inquiry Status Controls */}
            <section className="space-y-2.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                Update Inquiry Status
              </h3>
              <div
                className="grid grid-cols-4 gap-1 rounded-lg border border-stone-border bg-cream p-1"
                role="group"
                aria-label="Update inquiry status"
              >
                {STATUS_STEPS.map((st) => {
                  const active = inquiry.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={busy}
                      onClick={() => void onStatusChange(inquiry, st)}
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                        active
                          ? "bg-forest text-cream shadow-xs"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {st}
                    </button>
                  );
                })}
              </div>

              {canConfirmAndReserve && product && onConfirmAndReserve && (
                <Button
                  type="button"
                  variant="terracotta"
                  size="sm"
                  className="w-full"
                  disabled={busy}
                  onClick={() => void onConfirmAndReserve(inquiry, product)}
                >
                  <BookmarkCheck className="h-4 w-4" />
                  Confirm &amp; Mark {product.sku} Reserved
                </Button>
              )}

              {canDeductMeatStock && (
                <Button
                  type="button"
                  variant="terracotta"
                  size="sm"
                  className="w-full"
                  disabled={busy}
                  onClick={() => void onConfirmAndDeduct(inquiry)}
                >
                  <PackageCheck className="h-4 w-4" />
                  Confirm &amp; Deduct {requestedQty} {product?.unit ?? "unit"}
                </Button>
              )}
            </section>

            {/* Direct Live Animal Status Control (Available / Reserved / Sold) */}
            {isLinkedLivestock && product && onLivestockStatusChange && (
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
                    Animal Availability ({product.sku})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const expiry = getReservationExpiryInfo(
                        product,
                        reservationExpiryHours
                      );
                      return expiry.remainingLabel ? (
                        <span className="font-mono text-[10px] text-terracotta">
                          {expiry.remainingLabel}
                        </span>
                      ) : null;
                    })()}
                    <StatusBadge
                      status={product.status}
                      listingType={product.listing_type}
                    />
                  </div>
                </div>
                <div
                  className="grid grid-cols-3 gap-1 rounded-lg border border-stone-border bg-cream p-1"
                  role="group"
                  aria-label={`Update ${product.sku} availability`}
                >
                  {(["available", "reserved", "sold"] as const).map((st) => {
                    const active = product.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void onLivestockStatusChange(inquiry, product, st)
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                          active
                            ? "bg-forest text-cream shadow-xs"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {st}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Footer: Copy Summary + Explicit Opt-In Edit Listing + Close */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-stone-hairline bg-card px-4 py-3 sm:px-5 sm:py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const summary = formatOrderSummary(inquiry, product, {
                    ignoreVisibility: true,
                  });
                  const ok = await copyTextToClipboard(summary);
                  if (ok) {
                    setCopiedSummary(true);
                    setTimeout(() => setCopiedSummary(false), 2200);
                  }
                }}
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-forest" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Summary
                  </>
                )}
              </Button>

              {product && onEditProduct && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onEditProduct(product);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Listing
                </Button>
              )}
            </div>

            <Button type="button" variant="default" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
