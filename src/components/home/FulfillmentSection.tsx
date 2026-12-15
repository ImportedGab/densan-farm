import { MapPin, Truck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { FarmSettings } from "@/types/database";

interface FulfillmentSectionProps {
  settings: FarmSettings | null;
}

export function FulfillmentSection({ settings }: FulfillmentSectionProps) {
  const pickupHours =
    settings?.pickup_hours?.trim() || "Monday – Sunday, 7:00 AM – 5:00 PM";
  const deliveryAreas =
    settings?.delivery_areas?.trim() || "Town Proper & neighboring barangays";
  const mapsUrl =
    settings?.google_maps_url?.trim() ||
    "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5";

  return (
    <section className="border-b border-stone-hairline bg-sand/60 py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            How to Receive
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
            Farm Pickup &amp; Local Delivery
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Pickup Card */}
          <Card className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center gap-2.5 text-forest">
                <MapPin className="h-5 w-5" />
                <span className="font-mono text-xs font-medium uppercase tracking-wider">
                  Farm Pickup
                </span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-medium text-ink">
                Visit &amp; Pick Up at Densan Farm
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Inspect live animals in person or collect pre-ordered meat packs straight from our farm gate.
              </p>
              <div className="mt-4 border-t border-stone-hairline pt-3 font-mono text-xs text-ink">
                Hours: {pickupHours}
              </div>
            </div>

            {mapsUrl && (
              <div className="mt-5">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <MapPin className="h-4 w-4" />
                  Open in Google Maps
                </a>
              </div>
            )}
          </Card>

          {/* Delivery Card */}
          <Card className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center gap-2.5 text-terracotta">
                <Truck className="h-5 w-5" />
                <span className="font-mono text-xs font-medium uppercase tracking-wider">
                  Local Delivery
                </span>
              </div>
              <h3 className="mt-3 font-serif text-xl font-medium text-ink">
                Scheduled Delivery to Nearby Towns
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Meats travel in insulated coolers at 0–4°C. Livestock transport can be arranged upon confirmation.
              </p>
              <div className="mt-4 border-t border-stone-hairline pt-3 font-mono text-xs text-ink">
                Areas: {deliveryAreas}
              </div>
            </div>

            <div className="mt-5">
              <a
                href="#contact"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Check Delivery Availability
              </a>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
