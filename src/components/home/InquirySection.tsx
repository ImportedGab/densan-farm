import { useState, type FormEvent } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function InquirySection() {
  const [inquiryType, setInquiryType] = useState<"livestock" | "meat">("livestock");
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [submittedNote, setSubmittedNote] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmittedNote(true);
  }

  return (
    <section id="contact" className="scroll-mt-20 bg-cream py-12 md:py-16">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Direct Channels */}
        <div className="space-y-4 lg:col-span-5">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Direct Contact
          </p>
          <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
            Reserve or Place an Order
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            Message us directly on Messenger or Viber for quick photos and transport quotes, or send a structured inquiry here.
          </p>

          <div className="flex flex-col gap-2.5 pt-2">
            <a
              href="https://m.me/"
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ className: "justify-start" })}
            >
              <MessageCircle className="h-4 w-4" />
              Message on Messenger
            </a>
            <a
              href="tel:+639000000000"
              className={buttonVariants({ variant: "outline", className: "justify-start" })}
            >
              <Phone className="h-4 w-4" />
              Call / SMS Farm Line
            </a>
            <a
              href="viber://chat"
              className={buttonVariants({ variant: "secondary", className: "justify-start" })}
            >
              <MessageCircle className="h-4 w-4" />
              Chat on Viber
            </a>
          </div>
        </div>

        {/* Right: Structured Form Shell */}
        <div className="lg:col-span-7">
          <Card className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Inquiry Type */}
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
                  <Input id="buyer-name" required placeholder="Juan Dela Cruz" className="mt-1.5" />
                </div>
                <div>
                  <label htmlFor="buyer-contact" className="block text-xs font-medium text-ink-muted">
                    Phone / Messenger Name
                  </label>
                  <Input id="buyer-contact" required placeholder="0917 000 0000" className="mt-1.5" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="item-ref" className="block text-xs font-medium text-ink-muted">
                    Item / Cut Reference
                  </label>
                  <Input
                    id="item-ref"
                    placeholder={inquiryType === "livestock" ? "e.g. DF-C01 Brahman Heifer" : "e.g. DF-M01 Ribeye"}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label htmlFor="item-qty" className="block text-xs font-medium text-ink-muted">
                    {inquiryType === "livestock" ? "Quantity (Head)" : "Quantity (kg / packs)"}
                  </label>
                  <Input id="item-qty" type="number" min="1" defaultValue="1" className="mt-1.5" />
                </div>
              </div>

              {/* Fulfillment Toggle */}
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
                  <label htmlFor="delivery-address" className="block text-xs font-medium text-ink-muted">
                    Barangay / Delivery Address
                  </label>
                  <Input
                    id="delivery-address"
                    required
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
                  placeholder="Preferred pickup day, cut thickness, or questions"
                  className="mt-1.5 w-full rounded-md border border-stone-border bg-card px-3 py-2 text-base md:text-sm text-ink placeholder:text-ink-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button type="submit" variant={inquiryType === "meat" ? "terracotta" : "default"}>
                  Send Inquiry
                </Button>
                {submittedNote && (
                  <p className="text-xs font-medium text-forest">
                    UI preview ready — live submission connects to Supabase in Sprint 2–3.
                  </p>
                )}
              </div>
            </form>
          </Card>
        </div>
      </div>
    </section>
  );
}
