import { useState } from "react";
import { ExternalLink, Layers, MapPin, Truck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { FarmSettings } from "@/types/database";

const DEFAULT_FARM_COORDS = "10.915570,124.972297";
const DEFAULT_MAPS_URL = "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5";

type MapMode = "m" | "h";

const MAP_MODES: Array<{ value: MapMode; label: string }> = [
  { value: "m", label: "Map" },
  { value: "h", label: "Satellite" },
];

function buildEmbedMapUrl(mapsUrl: string, mode: MapMode): string {
  const coordMatch = mapsUrl.match(/(-?\d+\.\d+)[,\s+]+(-?\d+\.\d+)/);
  const query = coordMatch
    ? `${coordMatch[1]},${coordMatch[2]}`
    : DEFAULT_FARM_COORDS;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=${mode}&z=16&output=embed`;
}

interface FulfillmentSectionProps {
  settings: FarmSettings | null;
}

export function FulfillmentSection({ settings }: FulfillmentSectionProps) {
  const [mapMode, setMapMode] = useState<MapMode>("m");

  const pickupHours =
    settings?.pickup_hours?.trim() || "Monday – Sunday, 7:00 AM – 5:00 PM";
  const deliveryAreas =
    settings?.delivery_areas?.trim() || "Town Proper & neighboring barangays";
  const mapsUrl = settings?.google_maps_url?.trim() || DEFAULT_MAPS_URL;
  const embedUrl = buildEmbedMapUrl(mapsUrl, mapMode);

  return (
    <section className="border-b border-stone-hairline bg-sand/60 py-14 md:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
              How to Receive
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-ink sm:text-3xl">
              Farm Pickup &amp; Local Delivery
            </h2>
          </div>

          {/* Map Layer Mode Switcher */}
          <div
            className="inline-flex items-center gap-1 self-start rounded-lg border border-stone-border bg-card p-1 shadow-xs sm:self-auto"
            role="group"
            aria-label="Map view mode"
          >
            <span className="hidden items-center gap-1 px-2 font-mono text-[10px] uppercase tracking-wider text-ink-subtle sm:inline-flex">
              <Layers className="h-3.5 w-3.5" />
              View
            </span>
            {MAP_MODES.map((mode) => {
              const active = mapMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setMapMode(mode.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-forest text-cream shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-10">
          {/* 70% Left: Taller Interactive Farm Location Map + Pickup Info */}
          <Card className="-mx-4 flex flex-col overflow-hidden rounded-none border-x-0 sm:mx-0 sm:rounded-xl sm:border lg:col-span-7">
            <div className="relative aspect-video h-[380px] w-full shrink-0 bg-sand/50 sm:h-[360px] lg:h-[480px]">
              <iframe
                key={embedUrl}
                title={`Densan Farm Location Map (${mapMode})`}
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="absolute inset-0 block h-full w-full border-0"
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-stone-hairline bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-forest">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider">
                    Farm Pickup · Densan Farm
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-ink-muted">
                  Hours: {pickupHours}
                </p>
              </div>

              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "shrink-0",
                  })}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Google Maps
                </a>
              )}
            </div>
          </Card>

          {/* 30% Right: Compact Local Delivery Card */}
          <Card className="flex flex-col justify-between p-6 lg:col-span-3">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-terracotta">
                <Truck className="h-4 w-4 shrink-0" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider">
                  Local Delivery
                </span>
              </div>

              <h3 className="font-serif text-2xl font-medium text-ink">
                Nearby Delivery
              </h3>

              <p className="text-sm leading-relaxed text-ink-muted">
                Chilled meats travel in insulated coolers (0–4°C). Livestock transport arranged upon confirmation.
              </p>

              <div className="rounded-md border border-stone-hairline bg-sand/45 px-3.5 py-3">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Covered Areas
                </span>
                <p className="mt-1 font-mono text-xs leading-relaxed text-ink">
                  {deliveryAreas}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <a
                href="#contact"
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "w-full h-10",
                })}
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
