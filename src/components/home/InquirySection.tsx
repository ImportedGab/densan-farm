import { Mail, MessageCircle, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { FarmSettings } from "@/types/database";

interface InquirySectionProps {
  settings: FarmSettings | null;
}

export function InquirySection({ settings }: InquirySectionProps) {
  const messengerUrl = settings?.messenger_url?.trim() || "";
  const phone = settings?.phone?.trim() || "";
  const viber = settings?.viber?.trim() || "";
  const email = settings?.email?.trim() || "";

  const cleanPhoneHref = phone.replace(/[^\d+]/g, "");
  const cleanViberHref = viber.replace(/[^\d+]/g, "");

  return (
    <section id="contact" className="scroll-mt-20 bg-cream py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-stone-hairline bg-card p-6 sm:p-8 lg:grid-cols-12">
          {/* Left: Direct Contact Copy */}
          <div className="space-y-3 lg:col-span-5">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
              Direct Contact
            </p>
            <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
              Talk Directly With the Farm
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Have a general question, bulk inquiry, or want to schedule a farm visit? Reach us directly on any active channel below—or tap any animal or meat cut above to reserve online.
            </p>
          </div>

          {/* Right: Active Contact Channels */}
          {(messengerUrl || phone || viber || email) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {messengerUrl && (
                <a
                  href={messengerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({
                    className: "h-12 justify-start px-4",
                  })}
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span className="truncate">Message on Facebook</span>
                </a>
              )}

              {phone && (
                <a
                  href={`tel:${cleanPhoneHref}`}
                  className={buttonVariants({
                    variant: "outline",
                    className: "h-12 justify-start px-4",
                  })}
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span className="truncate">Call / SMS: {phone}</span>
                </a>
              )}

              {viber && (
                <a
                  href={`viber://chat?number=${encodeURIComponent(cleanViberHref)}`}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "h-12 justify-start px-4",
                  })}
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span className="truncate">Chat on Viber ({viber})</span>
                </a>
              )}

              {email && (
                <a
                  href={`mailto:${email}`}
                  className={buttonVariants({
                    variant: "outline",
                    className: "h-12 justify-start px-4",
                  })}
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">{email}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
