import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { submitInquiry } from "@/services/inquiryService";
import type {
  FulfillmentMethod,
  Inquiry,
  InquiryType,
  Product,
} from "@/types/database";

interface InquiryFormProps {
  selectedProduct?: Product | null;
  onClearProduct?: () => void;
  defaultType?: InquiryType;
}

export function InquiryForm({
  selectedProduct = null,
  onClearProduct,
  defaultType = "livestock",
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
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Inquiry | null>(null);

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
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const parsedQty = Number(qty);
      const created = await submitInquiry({
        product_id: selectedProduct?.id ?? null,
        product_snapshot: itemRef.trim(),
        inquiry_type: inquiryType,
        buyer_name: buyerName,
        contact_info: contactInfo,
        requested_qty: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1,
        fulfillment_method: fulfillment,
        delivery_address: fulfillment === "delivery" ? deliveryAddress : null,
        message,
      });
      setSubmitted(created);
      setBuyerName("");
      setContactInfo("");
      setDeliveryAddress("");
      setMessage("");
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
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSubmitted(null);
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
              required
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="0917 000 0000"
              className="mt-1.5"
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
            <label htmlFor="item-qty" className="block text-xs font-medium text-ink-muted">
              {inquiryType === "livestock"
                ? "Quantity (Head)"
                : `Quantity (${selectedProduct?.unit ?? "kg / packs"})`}
            </label>
            <Input
              id="item-qty"
              type="number"
              min="1"
              step="any"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="mt-1.5"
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
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Preferred pickup day, cut thickness, or questions"
            className="mt-1.5 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          />
        </div>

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
