import { Mail, MessageCircle, Phone } from "lucide-react";
import { InquiryForm } from "@/components/inquiry/InquiryForm";
import { buttonVariants } from "@/components/ui/button";
import type { FarmSettings, Product } from "@/types/database";

interface InquirySectionProps {
  settings: FarmSettings | null;
  selectedProduct: Product | null;
  onClearProduct: () => void;
}

export function InquirySection({
  settings,
  selectedProduct,
  onClearProduct,
}: InquirySectionProps) {
  const messengerUrl = settings?.messenger_url?.trim() || "";
  const phone = settings?.phone?.trim() || "";
  const viber = settings?.viber?.trim() || "";
  const email = settings?.email?.trim() || "";

  const cleanPhoneHref = phone.replace(/[^\d+]/g, "");
  const cleanViberHref = viber.replace(/[^\d+]/g, "");

  return (
    <section id="contact" className="scroll-mt-20 bg-cream py-12 md:py-16">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Direct Channels (channel-agnostic; blank channels stay hidden) */}
        <div className="space-y-4 lg:col-span-5">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            Direct Contact
          </p>
          <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
            Reserve or Place an Order
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            Send a reservation or meat order directly using this form, or reach us through any of our active channels below.
          </p>

          {(messengerUrl || phone || viber || email) && (
            <div className="flex flex-col gap-2.5 pt-2">
              {messengerUrl && (
                <a
                  href={messengerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ className: "justify-start" })}
                >
                  <MessageCircle className="h-4 w-4" />
                  Message on Messenger
                </a>
              )}

              {phone && (
                <a
                  href={`tel:${cleanPhoneHref}`}
                  className={buttonVariants({
                    variant: "outline",
                    className: "justify-start",
                  })}
                >
                  <Phone className="h-4 w-4" />
                  Call / SMS: {phone}
                </a>
              )}

              {viber && (
                <a
                  href={`viber://chat?number=${encodeURIComponent(cleanViberHref)}`}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "justify-start",
                  })}
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on Viber ({viber})
                </a>
              )}

              {email && (
                <a
                  href={`mailto:${email}`}
                  className={buttonVariants({
                    variant: "ghost",
                    className: "justify-start",
                  })}
                >
                  <Mail className="h-4 w-4" />
                  {email}
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right: Structured Form */}
        <div className="lg:col-span-7">
          <InquiryForm
            selectedProduct={selectedProduct}
            onClearProduct={onClearProduct}
          />
        </div>
      </div>
    </section>
  );
}
