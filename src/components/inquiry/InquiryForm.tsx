import { useEffect, useState, type FormEvent } from "react";
import { Check, CheckCircle2, Copy, MessageCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  type FulfillmentMethod,
  type Inquiry,
  type InquiryType,
  type Product,
} from "@/types/database";

interface InquiryFormProps {
  selectedProduct?: Product | null;
  onClearProduct?: () => void;
  defaultType?: InquiryType;
  facebookUrl?: string;
}

const DEFAULT_FACEBOOK_URL =
  "https://www.facebook.com/profile.php?id=61593779994123";

export function InquiryForm({
  selectedProduct = null,
  onClearProduct,
  defaultType = "livestock",
  facebookUrl,
}: InquiryFormProps) {
  const [inquiryType, setInquiryType] = useState<InquiryType>(
    selectedProduct ? selectedProduct.listing_type : defaultType
  );
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>("pickup");
  const [buyerName, setBuyerName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [itemRef, setItemRef] = useState(
    selectedProduct ? `${selectedProduct.sku} · ${selectedProduct.name}` : ""
  );
  const [qty, setQty] = useState("1");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Inquiry | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (selectedProduct) {
      setInquiryType(selectedProduct.listing_type);
      setItemRef(`${selectedProduct.sku} · ${selectedProduct.name}`);
      setSubmitted(null);
      setErrorMsg(null);
    }
  }, [selectedProduct]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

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
    if (
      selectedProduct &&
      selectedProduct.stock_qty > 0 &&
      parsedQty > selectedProduct.stock_qty
    ) {
      setErrorMsg(
        `Only ${selectedProduct.stock_qty} ${selectedProduct.unit} available in stock.`
      );
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const created = await submitInquiry({
        product_id: selectedProduct?.id ?? null,
        product_snapshot: itemRef.trim(),
        inquiry_type: inquiryType,
        buyer_name: buyerName,
        contact_info: contactInfo,
        requested_qty: parsedQty,
        fulfillment_method: fulfillment,
        delivery_address: fulfillment === "delivery" ? deliveryAddress : null,
        message,
        website_hp: websiteHp,
      });
      setSubmitted(created);
      setBuyerName("");
      setContactInfo("");
      setDeliveryAddress("");
      setMessage("");
      setWebsiteHp("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not send inquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Card className="p-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-forest">
            <CheckCircle2 className="h-5 w-5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              Inquiry Received
            </span>
          </div>
          <h3 className="font-serif text-2xl font-medium text-ink">
            Thank you, {submitted.buyer_name}.
          </h3>
          <p className="text-sm leading-relaxed text-ink-muted">
            We received your{" "}
            <span className="font-medium text-ink">
              {submitted.fulfillment_method === "delivery" ? "delivery" : "farm pickup"}
            </span>{" "}
            request
            {submitted.product_snapshot ? ` for ${submitted.product_snapshot}` : ""}. Our team will reach out via{" "}
            <span className="font-mono text-ink">{submitted.contact_info}</span>.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={async () => {
                const summary = formatOrderSummary(submitted, selectedProduct);
                const ok = await copyTextToClipboard(summary);
                if (ok) {
                  setCopiedSummary(true);
                  setTimeout(() => setCopiedSummary(false), 2200);
                }
              }}
            >
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5" />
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
              href={facebookUrl?.trim() || DEFAULT_FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0084FF] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0073E6]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Open Facebook Page
            </a>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSubmitted(null);
                setCopiedSummary(false);
                if (!selectedProduct) setItemRef("");
              }}
            >
              Send Another Inquiry
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Invisible anti-spam honeypot field */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="inquiry-website-hp">Website</label>
          <input
            id="inquiry-website-hp"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
        </div>
        {selectedProduct && (
          <div className="flex items-center justify-between gap-2 rounded-md border border-forest/25 bg-sand/70 px-3 py-2 text-xs">
            <span className="font-mono font-medium text-forest">
              Selected: {selectedProduct.sku} · {selectedProduct.name}
            </span>
            {onClearProduct && (
              <button
                type="button"
                onClick={() => {
                  onClearProduct();
                  setItemRef("");
                }}
                aria-label="Clear selected product"
                className="text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        <div>
          <span className="block font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
            I am inquiring about
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setInquiryType("livestock")}
              className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                inquiryType === "livestock"
                  ? "border-forest bg-forest text-cream"
                  : "border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              Live Animal
            </button>
            <button
              type="button"
              onClick={() => setInquiryType("meat")}
              className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                inquiryType === "meat"
                  ? "border-terracotta bg-terracotta text-cream"
                  : "border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              Farm Meat Order
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="buyer-name" className="block text-xs font-medium text-ink-muted">
              Your Name
            </label>
            <Input
              id="buyer-name"
              required
              maxLength={120}
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className="mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="buyer-contact" className="block text-xs font-medium text-ink-muted">
              Phone / Messenger Name
            </label>
            <Input
              id="buyer-contact"
              type="tel"
              required
              maxLength={80}
              value={contactInfo}
              onChange={(e) => setContactInfo(formatContactInput(e.target.value))}
              placeholder="0992 123 4567"
              className="mt-1.5 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="item-ref" className="block text-xs font-medium text-ink-muted">
              Item / Cut Reference
            </label>
            <Input
              id="item-ref"
              value={itemRef}
              onChange={(e) => setItemRef(e.target.value)}
              placeholder={
                inquiryType === "livestock"
                  ? "e.g. DF-C01 Brahman Heifer"
                  : "e.g. DF-M01 Ribeye"
              }
              className="mt-1.5"
            />
          </div>
          <div>
            <label
              htmlFor="item-qty"
              className="flex items-baseline justify-between gap-1 text-xs font-medium text-ink-muted"
            >
              <span>
                {inquiryType === "livestock"
                  ? "Quantity (Head)"
                  : `Quantity (${selectedProduct?.unit ?? "kg / packs"})`}
              </span>
              {selectedProduct && (
                <span className="font-mono text-[10px] text-ink-subtle">
                  Max {Math.max(0, selectedProduct.stock_qty)} {selectedProduct.unit}
                </span>
              )}
            </label>
            <Input
              id="item-qty"
              type="number"
              min={selectedProduct?.unit === "kg" ? "0.5" : "1"}
              max={
                selectedProduct
                  ? Math.max(1, selectedProduct.stock_qty)
                  : undefined
              }
              step={selectedProduct?.unit === "kg" ? "any" : "1"}
              value={qty}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") {
                  setQty("");
                  return;
                }
                const num = Number(raw);
                if (
                  selectedProduct &&
                  selectedProduct.stock_qty > 0 &&
                  Number.isFinite(num) &&
                  num > selectedProduct.stock_qty
                ) {
                  setQty(String(selectedProduct.stock_qty));
                  return;
                }
                setQty(raw);
              }}
              className="mt-1.5 font-mono"
            />
          </div>
        </div>

        <div>
          <span className="block font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
            Pickup or Delivery
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFulfillment("pickup")}
              className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                fulfillment === "pickup"
                  ? "border-forest bg-sand text-forest"
                  : "border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              Farm Pickup
            </button>
            <button
              type="button"
              onClick={() => setFulfillment("delivery")}
              className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                fulfillment === "delivery"
                  ? "border-forest bg-sand text-forest"
                  : "border-stone-border bg-card text-ink-muted hover:text-ink"
              }`}
            >
              Local Delivery
            </button>
          </div>
        </div>

        {fulfillment === "delivery" && (
          <div>
            <label
              htmlFor="delivery-address"
              className="block text-xs font-medium text-ink-muted"
            >
              Barangay / Delivery Address
            </label>
            <Input
              id="delivery-address"
              required
              maxLength={300}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Barangay, street, and landmark"
              className="mt-1.5"
            />
          </div>
        )}

        <div>
          <label htmlFor="buyer-notes" className="block text-xs font-medium text-ink-muted">
            Notes (optional)
          </label>
          <textarea
            id="buyer-notes"
            rows={3}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Preferred pickup day, cut thickness, or questions"
            className="mt-1.5 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          />
        </div>

        {(() => {
          const parsedQty = Number(qty);
          const liveEst = calculateEstimatedTotal(
            selectedProduct ?? undefined,
            parsedQty
          );
          if (liveEst === null || !selectedProduct || selectedProduct.price === null) {
            return null;
          }
          return (
            <div className="rounded-md border border-[#C5DBC7] bg-[#E6F0E7]/65 px-3.5 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
                  Estimated Total
                </span>
                <span className="font-mono text-base font-semibold text-forest">
                  {formatPricePHP(liveEst)}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                {formatPricePHP(selectedProduct.price)} × {parsedQty}{" "}
                {selectedProduct.unit} · Final total confirmed by farm
              </p>
            </div>
          );
        })()}

        {errorMsg && (
          <p className="text-xs font-medium text-[#A8531B]" role="alert">
            {errorMsg}
          </p>
        )}

        <Button
          type="submit"
          disabled={submitting}
          variant={inquiryType === "meat" ? "terracotta" : "default"}
          className="w-full sm:w-auto"
        >
          {submitting ? "Sending..." : "Send Inquiry"}
        </Button>
      </form>
    </Card>
  );
}
