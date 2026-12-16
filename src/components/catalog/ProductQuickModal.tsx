import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Share2,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/catalog/StatusBadge";
import {
  FarmLocationMap,
  isSlowConnection,
  type MapViewMode,
} from "@/components/home/FarmLocationMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitInquiry } from "@/services/inquiryService";
import {
  copyTextToClipboard,
  formatContactInput,
  formatOrderSummary,
  validateContactInput,
} from "@/lib/utils";
import {
  calculateEstimatedTotal,
  formatPricePHP,
  getLiveLivestockAge,
  shouldShowPrice,
  type FarmSettings,
  type FulfillmentMethod,
  type Inquiry,
  type Product,
} from "@/types/database";

const DEFAULT_MAPS_URL = "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5";

interface ProductQuickModalProps {
  product: Product | null;
  settings?: FarmSettings | null;
  onClose: () => void;
}

function MessengerIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.145 2 11.259c0 2.913 1.454 5.512 3.726 7.21V22l3.405-1.869c.909.252 1.871.387 2.869.387 5.523 0 10-4.145 10-9.259C22 6.145 17.523 2 12 2Zm.995 12.468-2.548-2.718-4.972 2.718 5.469-5.805 2.611 2.718 4.909-2.718-5.469 5.805Z" />
    </svg>
  );
}

export function ProductQuickModal({
  product,
  settings,
  onClose,
}: ProductQuickModalProps) {
  const [activeImg, setActiveImg] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [mapMode, setMapMode] = useState<MapViewMode>(() =>
    isSlowConnection() ? "map" : "satellite"
  );
  const handleMapFallback = useCallback(() => {
    setMapMode("map");
  }, []);

  // Direct Order / Reservation Form State
  const [buyerName, setBuyerName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [qty, setQty] = useState("1");
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Inquiry | null>(null);

  // Accidental-close guard (active only when buyer has typed order info)
  const shakeTimerRef = useRef<number | null>(null);
  const [outsideClicks, setOutsideClicks] = useState(0);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const isOrderDirty =
    !submitted &&
    Boolean(
      buyerName.trim() ||
        contactInfo.trim() ||
        deliveryAddress.trim() ||
        message.trim()
    );

  function triggerShake() {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setIsShaking(false);
    window.requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setIsShaking(false);
      }, 290);
    });
  }

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!product) return;
    setActiveImg(0);
    setDescExpanded(false);
    setCopied(false);
    setBuyerName("");
    setContactInfo("");
    setQty("1");
    setFulfillment("pickup");
    setDeliveryAddress("");
    setMessage("");
    setWebsiteHp("");
    setErrorMsg(null);
    setSubmitted(null);
    setOutsideClicks(0);
    setConfirmDiscardOpen(false);
    setIsShaking(false);
  }, [product]);

  function handleRequestClose() {
    if (!isOrderDirty) {
      onClose();
      return;
    }
    setOutsideClicks(0);
    setConfirmDiscardOpen(true);
    triggerShake();
  }

  function handleBackdropClick() {
    if (!isOrderDirty) {
      onClose();
      return;
    }
    const next = outsideClicks + 1;
    if (next >= 3) {
      onClose();
      return;
    }
    setConfirmDiscardOpen(false);
    setOutsideClicks(next);
    triggerShake();
  }

  useEffect(() => {
    if (!product) return;
    const imgCount = product.images.length;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (confirmDiscardOpen) {
          setConfirmDiscardOpen(false);
        } else if (!isOrderDirty) {
          onClose();
        } else {
          setOutsideClicks(0);
          setConfirmDiscardOpen(true);
        }
      } else if (e.key === "ArrowLeft" && imgCount > 1) {
        setActiveImg((prev) => (prev - 1 + imgCount) % imgCount);
      } else if (e.key === "ArrowRight" && imgCount > 1) {
        setActiveImg((prev) => (prev + 1) % imgCount);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [product, isOrderDirty, confirmDiscardOpen, onClose]);

  if (!product) return null;

  const images = product.images ?? [];
  const hasImages = images.length > 0;
  const currentImage = hasImages ? images[activeImg] ?? images[0] : null;

  const showPrice = shouldShowPrice(product);
  const isUnavailable = product.status === "sold" || product.status === "sold_out";
  const isReserved = product.status === "reserved";

  const resolvedMessengerUrl =
    settings?.messenger_url?.trim() ||
    "https://www.facebook.com/profile.php?id=61593779994123";
  const resolvedMapsUrl =
    settings?.google_maps_url?.trim() || DEFAULT_MAPS_URL;
  const pickupHours =
    settings?.pickup_hours?.trim() || "Monday – Sunday, 7:00 AM – 5:00 PM";
  const deliveryAreas =
    settings?.delivery_areas?.trim() || "Town Proper & neighboring barangays";

  const submitLabel = isUnavailable
    ? product.status === "sold"
      ? "Sold"
      : "Sold Out"
    : isReserved
    ? "Send Backup Inquiry"
    : !showPrice
    ? "Send Price Inquiry"
    : product.listing_type === "meat"
    ? "Confirm Order"
    : "Confirm Reservation";

  const detailRows: { label: string; value: string }[] =
    product.listing_type === "livestock"
      ? [
          { label: "SKU / Batch", value: product.sku },
          { label: "Category", value: product.category },
          ...(product.details.breed
            ? [{ label: "Breed", value: String(product.details.breed) }]
            : []),
          ...(getLiveLivestockAge(product)
            ? [{ label: "Age", value: getLiveLivestockAge(product)! }]
            : []),
          ...(product.details.weight_kg
            ? [{ label: "Est. Weight", value: `~${product.details.weight_kg} kg` }]
            : []),
          {
            label: "Health / Vaccines",
            value: String(product.details.vaccines || "Recorded at farm"),
          },
          {
            label: "Available Stock",
            value: `${product.stock_qty} ${product.unit}`,
          },
        ]
      : [
          { label: "SKU / Cut ID", value: product.sku },
          { label: "Category", value: product.category },
          ...(product.details.cut_type
            ? [{ label: "Cut Type", value: String(product.details.cut_type) }]
            : []),
          {
            label: "Packaging",
            value: String(product.details.packaging || `1 ${product.unit}`),
          },
          {
            label: "Cold Chain",
            value: String(product.details.cold_chain || "Chilled 0–4°C"),
          },
          {
            label: "Available Stock",
            value: `${product.stock_qty} ${product.unit}`,
          },
        ];

  const longDescription = (product.description?.length ?? 0) > 130;
  const displayedDescription =
    longDescription && !descExpanded
      ? `${product.description.slice(0, 130).trimEnd()}...`
      : product.description;

  async function handleCopyLink() {
    if (!product) return;
    const shareUrl = `${window.location.origin}/livestock/${product.sku}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) return;

    const contactError = validateContactInput(contactInfo);
    if (contactError) {
      setErrorMsg(contactError);
      return;
    }

    const parsedQty = Number(qty);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setErrorMsg("Please enter a valid quantity.");
      return;
    }
    if (product.stock_qty > 0 && parsedQty > product.stock_qty) {
      setErrorMsg(
        `Only ${product.stock_qty} ${product.unit} available in stock.`
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const created = await submitInquiry({
        product_id: product.id,
        product_snapshot: `${product.sku} · ${product.name}`,
        inquiry_type: product.listing_type,
        buyer_name: buyerName,
        contact_info: contactInfo,
        requested_qty: parsedQty,
        fulfillment_method: fulfillment,
        delivery_address: fulfillment === "delivery" ? deliveryAddress : null,
        message: message.trim() || "Available pa po?",
        website_hp: websiteHp,
      });
      setSubmitted(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not submit your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const showOutsideBanner = outsideClicks > 0 && !confirmDiscardOpen;
  const clicksRemaining = Math.max(0, 3 - outsideClicks);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 backdrop-blur-[2px] lg:items-center lg:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="marketplace-modal-title"
      onClick={handleBackdropClick}
    >
      <div
        className={`relative flex h-[95vh] w-full max-w-6xl flex-col overflow-y-auto rounded-t-2xl border border-stone-border bg-card shadow-2xl lg:h-[88vh] lg:max-h-[820px] lg:flex-row lg:overflow-hidden lg:rounded-xl ${
          isShaking ? "animate-modal-shake" : ""
        }`}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={() => {
          if (outsideClicks > 0) setOutsideClicks(0);
        }}
      >
        {/* 3-Click Outside Shake Banner */}
        {showOutsideBanner && (
          <div
            role="status"
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#EDCCA9] bg-[#FDF0E6] px-3.5 py-2.5 text-xs text-[#6F3310] shadow-lg"
          >
            <span className="font-medium">
              {`Unsaved order details — click outside ${clicksRemaining} more ${
                clicksRemaining === 1 ? "time" : "times"
              } to close`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOutsideClicks(0);
                  setConfirmDiscardOpen(false);
                }}
                className="rounded-md bg-forest px-2.5 py-1 text-xs font-medium text-cream transition-colors hover:bg-forest/90 cursor-pointer"
              >
                Continue Editing
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#D8B08A] bg-card px-2.5 py-1 text-xs font-medium text-[#8C3F14] transition-colors hover:bg-cream cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}
        {/* =================================================================
            LEFT PANE: Marketplace Photo Gallery Stage
           ================================================================= */}
        <div className="relative flex aspect-[4/3] w-full shrink-0 flex-col justify-between overflow-hidden bg-[#181B18] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:flex-1">
          {/* Ambient Blurred Photo Backdrop */}
          {currentImage && (
            <img
              src={currentImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
            />
          )}

          {/* Top Bar Inside Photo Stage (Close Button + Counter) */}
          <div className="relative z-20 flex items-center justify-between p-3.5 sm:p-4">
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close listing"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink/70 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {images.length > 1 && (
              <span className="rounded-full bg-ink/65 px-2.5 py-1 font-mono text-xs text-cream backdrop-blur-sm">
                {activeImg + 1} / {images.length}
              </span>
            )}
          </div>

          {/* Center Main Image + Left / Right Carousel Arrows */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 py-2 sm:px-12">
            {currentImage ? (
              <img
                src={currentImage}
                alt={product.name}
                className="max-h-full max-w-full rounded-sm object-contain shadow-lg"
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 px-10 py-14 text-center">
                <span className="font-mono text-xs uppercase tracking-widest text-sand/80">
                  {product.sku} · {product.category}
                </span>
                <span className="mt-1.5 font-serif text-lg text-cream/90">
                  No photo uploaded yet
                </span>
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImg(
                      (prev) => (prev - 1 + images.length) % images.length
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/65 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImg((prev) => (prev + 1) % images.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink/65 text-cream backdrop-blur-sm transition-colors hover:bg-ink cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip (Marketplace style) */}
          <div className="relative z-20 flex min-h-12 items-center justify-center px-4 pb-3 pt-1">
            {images.length > 1 && (
              <div className="flex max-w-full gap-2 overflow-x-auto rounded-lg bg-ink/55 p-1.5 backdrop-blur-sm">
                {images.map((src, idx) => (
                  <button
                    key={`${src.slice(0, 28)}-${idx}`}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`h-11 w-12 shrink-0 overflow-hidden rounded transition-opacity cursor-pointer ${
                      activeImg === idx
                        ? "ring-2 ring-cream opacity-100"
                        : "opacity-55 hover:opacity-90"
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
        </div>

        {/* =================================================================
            RIGHT PANE: Marketplace Details & Order Sidebar (Direction A)
           ================================================================= */}
        <div className="flex w-full flex-col bg-card lg:h-full lg:w-[420px] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-stone-border xl:w-[440px]">
          <div className="space-y-5 p-5 sm:p-6">
            {/* 1. Title, Price & Quick Action Bar */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-ink-subtle">
                    {product.sku} · {product.category}
                  </span>
                  <StatusBadge
                    status={product.status}
                    listingType={product.listing_type}
                  />
                </div>

                <Link
                  to={`/livestock/${product.sku}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                >
                  Full page
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div>
                <h2
                  id="marketplace-modal-title"
                  className="font-serif text-2xl font-medium leading-tight text-ink"
                >
                  {product.name}
                </h2>

                <div className="mt-1.5">
                  {showPrice && product.price !== null ? (
                    <span className="font-mono text-xl font-semibold text-ink">
                      {formatPricePHP(product.price)}{" "}
                      <span className="text-xs font-normal text-ink-subtle">
                        / {product.unit}
                      </span>
                    </span>
                  ) : (
                    <span className="font-serif text-xl italic text-terracotta">
                      Ask for Price
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-ink-subtle">
                  Listed by Densan Farm · Farm Pickup &amp; Local Delivery
                </p>
              </div>

              {/* Marketplace-Style Action Bar: Blue Messenger CTA + Share Button */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={resolvedMessengerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-[#0084FF] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0073E0]"
                >
                  <MessengerIcon className="h-4 w-4 shrink-0" />
                  Message on Facebook
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  title="Copy shareable link"
                  aria-label="Copy shareable link"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-stone-border bg-sand/60 px-3 text-xs font-medium text-ink transition-colors hover:bg-sand cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-forest" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" />
                      Share
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2. Details Section (Key-Value Specs + Expandable Description) */}
            <div className="space-y-3 border-t border-stone-hairline pt-4">
              <h3 className="font-serif text-base font-semibold text-ink">
                Details
              </h3>

              <dl className="space-y-2 text-xs">
                {detailRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-12 gap-2 leading-snug"
                  >
                    <dt className="col-span-5 font-medium text-ink-muted">
                      {row.label}
                    </dt>
                    <dd className="col-span-7 font-mono text-ink">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {product.description && (
                <div className="pt-1 text-sm leading-relaxed text-ink-muted">
                  <p>{displayedDescription}</p>
                  {longDescription && (
                    <button
                      type="button"
                      onClick={() => setDescExpanded((prev) => !prev)}
                      className="mt-1 text-xs font-semibold text-forest hover:underline cursor-pointer"
                    >
                      {descExpanded ? "See less" : "See more"}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. Farm Location & Map Preview Card */}
            <div className="space-y-2.5 border-t border-stone-hairline pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-semibold text-ink">
                  Farm Location
                </h3>
                <a
                  href={resolvedMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-forest hover:underline"
                >
                  Open Maps ↗
                </a>
              </div>

              <div className="overflow-hidden rounded-lg border border-stone-border bg-card">
                <FarmLocationMap
                  mapsUrl={resolvedMapsUrl}
                  mode={mapMode}
                  onAutoFallbackToMap={handleMapFallback}
                  heightClassName="h-[190px] sm:h-[210px]"
                  deferUntilVisible={false}
                />
                <div className="border-t border-stone-hairline bg-card px-3.5 py-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-forest">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider">
                      Farm Pickup · Densan Farm
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-ink-muted">
                    Hours: {pickupHours}
                  </p>
                  <p className="text-[11px] text-ink-subtle">
                    Local delivery: {deliveryAreas}
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Seller / Farm Information */}
            <div className="flex items-center justify-between border-t border-stone-hairline pt-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-forest font-serif text-lg font-semibold text-cream">
                  D
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">Densan Farm</p>
                  <p className="text-xs text-ink-muted">
                    Family-run livestock &amp; chilled farm meats
                  </p>
                </div>
              </div>
              <Link
                to="/#about"
                onClick={onClose}
                className="text-xs font-medium text-forest hover:underline"
              >
                Farm details
              </Link>
            </div>

            {/* 5. Direct Website Order / Reservation Section */}
            <div className="space-y-3.5 border-t border-stone-hairline pt-4">
              <div>
                <h3 className="font-serif text-base font-semibold text-ink">
                  {isUnavailable
                    ? "Listing Closed"
                    : isReserved
                    ? "Currently Reserved — Backup Inquiry"
                    : !showPrice
                    ? "Request Farm Price"
                    : product.listing_type === "meat"
                    ? "Order Direct from Farm"
                    : "Reserve This Animal"}
                </h3>
                {!isUnavailable && (
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {isReserved
                      ? "Someone has an active reservation on this animal. Leave your details to be contacted first if it becomes available again."
                      : "No Messenger needed — leave your details and we'll confirm directly."}
                  </p>
                )}
              </div>

              {submitted ? (
                <div className="space-y-3 rounded-xl border border-stone-border bg-cream/85 p-4">
                  <div className="inline-flex items-center gap-1.5 text-forest">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-xs font-semibold">
                      Request sent to Densan Farm
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Thank you,{" "}
                    <span className="font-medium text-ink">
                      {submitted.buyer_name}
                    </span>
                    . We&apos;ll reach out at{" "}
                    <span className="font-mono text-ink">
                      {submitted.contact_info}
                    </span>
                    .
                  </p>
                  <div className="space-y-2 border-t border-stone-hairline pt-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={async () => {
                        const summary = formatOrderSummary(submitted, product);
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
                          Order Summary Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Order Summary
                        </>
                      )}
                    </Button>
                    <a
                      href={resolvedMessengerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#0084FF] px-3 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0073E6]"
                    >
                      <MessengerIcon className="h-4 w-4" />
                      Open Facebook Page
                    </a>
                    <p className="text-[11px] text-ink-subtle">
                      Copy your summary, then tap Open Facebook Page to paste and confirm directly.
                    </p>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="space-y-3 rounded-xl border border-stone-border bg-cream/75 p-4"
                >
                  {/* Invisible anti-spam honeypot field */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                  >
                    <label htmlFor="qm-website-hp">Website</label>
                    <input
                      id="qm-website-hp"
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteHp}
                      onChange={(e) => setWebsiteHp(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="qm-buyer-name"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Your Name
                    </label>
                    <Input
                      id="qm-buyer-name"
                      required
                      maxLength={120}
                      disabled={isUnavailable}
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Juan Dela Cruz"
                      className="mt-1 h-10"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="qm-contact-info"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Phone / Viber / Messenger
                    </label>
                    <Input
                      id="qm-contact-info"
                      type="tel"
                      required
                      maxLength={80}
                      disabled={isUnavailable}
                      value={contactInfo}
                      onChange={(e) => setContactInfo(formatContactInput(e.target.value))}
                      placeholder="0992 123 4567"
                      className="mt-1 h-10 font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="col-span-5">
                      <label
                        htmlFor="qm-qty"
                        className="flex items-baseline justify-between gap-1 text-xs font-medium text-ink-muted"
                      >
                        <span>Qty ({product.unit})</span>
                        <span className="font-mono text-[10px] text-ink-subtle">
                          Max {Math.max(0, product.stock_qty)}
                        </span>
                      </label>
                      <Input
                        id="qm-qty"
                        type="number"
                        min={product.unit === "kg" ? "0.5" : "1"}
                        max={Math.max(1, product.stock_qty)}
                        step={product.unit === "kg" ? "any" : "1"}
                        disabled={isUnavailable || product.stock_qty <= 0}
                        value={qty}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === "") {
                            setQty("");
                            return;
                          }
                          const num = Number(raw);
                          if (
                            Number.isFinite(num) &&
                            product.stock_qty > 0 &&
                            num > product.stock_qty
                          ) {
                            setQty(String(product.stock_qty));
                            return;
                          }
                          setQty(raw);
                        }}
                        className="mt-1 h-10 font-mono"
                      />
                    </div>

                    <div className="col-span-7">
                      <span className="block text-xs font-medium text-ink-muted">
                        Fulfillment
                      </span>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={isUnavailable}
                          onClick={() => setFulfillment("pickup")}
                          className={`h-10 rounded-md border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                            fulfillment === "pickup"
                              ? "border-forest bg-sand text-forest"
                              : "border-stone-border bg-card text-ink-muted hover:text-ink"
                          }`}
                        >
                          Pickup
                        </button>
                        <button
                          type="button"
                          disabled={isUnavailable}
                          onClick={() => setFulfillment("delivery")}
                          className={`h-10 rounded-md border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                            fulfillment === "delivery"
                              ? "border-forest bg-sand text-forest"
                              : "border-stone-border bg-card text-ink-muted hover:text-ink"
                          }`}
                        >
                          Delivery
                        </button>
                      </div>
                    </div>
                  </div>

                  {fulfillment === "delivery" && (
                    <div>
                      <label
                        htmlFor="qm-delivery-address"
                        className="block text-xs font-medium text-ink-muted"
                      >
                        Barangay / Delivery Address
                      </label>
                      <Input
                        id="qm-delivery-address"
                        required
                        maxLength={300}
                        disabled={isUnavailable}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Barangay, street & landmark"
                        className="mt-1 h-10"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="qm-message"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Note (optional)
                    </label>
                    <Input
                      id="qm-message"
                      maxLength={1000}
                      disabled={isUnavailable}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Available pa po? Preferred pickup day..."
                      className="mt-1 h-10"
                    />
                  </div>

                  {(() => {
                    const parsedQty = Number(qty);
                    const liveEst = calculateEstimatedTotal(product, parsedQty);
                    if (liveEst === null || product.price === null) return null;
                    return (
                      <div className="rounded-md border border-[#C5DBC7] bg-[#E6F0E7]/65 px-3 py-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
                            Est. Total
                          </span>
                          <span className="font-mono text-sm font-semibold text-forest">
                            {formatPricePHP(liveEst)}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                          {formatPricePHP(product.price)} × {parsedQty} {product.unit} · Final total confirmed by farm
                        </p>
                      </div>
                    );
                  })()}

                  {errorMsg && (
                    <p
                      className="text-xs font-medium text-[#A8531B]"
                      role="alert"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={isUnavailable || submitting}
                    variant={
                      product.listing_type === "meat" ? "terracotta" : "default"
                    }
                    className="h-10 w-full"
                  >
                    {submitting ? "Sending..." : submitLabel}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Centered Blurred Confirmation Popup */}
      {confirmDiscardOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="quick-discard-title"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDiscardOpen(false);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-stone-border bg-card p-6 shadow-2xl space-y-4"
          >
            <div>
              <h3
                id="quick-discard-title"
                className="font-serif text-xl font-medium text-ink"
              >
                Discard order details?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                You haven&apos;t sent your reservation yet. Would you like to continue editing or discard what you typed?
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="border-[#D8B08A] text-[#A8531B] hover:bg-[#FDF0E6] hover:text-[#8C3F14]"
              >
                Discard
              </Button>
              <Button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
              >
                Continue Editing
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
