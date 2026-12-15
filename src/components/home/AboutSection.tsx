import { MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { FarmSettings } from "@/types/database";

const DEFAULT_MAPS_URL = "https://maps.app.goo.gl/D7pVZM43iPLyjH8y5";

interface AboutSectionProps {
  settings: FarmSettings | null;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const pickupHours =
    settings?.pickup_hours?.trim() || "Monday – Sunday, 7:00 AM – 5:00 PM";
  const mapsUrl = settings?.google_maps_url?.trim() || DEFAULT_MAPS_URL;

  return (
    <section
      id="about"
      className="scroll-mt-20 border-t border-stone-hairline bg-sand/40 py-12 md:py-16"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-3 lg:col-span-7">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
            About Us
          </p>
          <h2 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
            About Densan Farm
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            Densan Farm is a family-run farm raising healthy cattle, hogs, goats, and poultry alongside freshly butchered, vacuum-sealed meats. Every animal is raised with clean water, balanced feed, and recorded health schedules so local families and buyers know exactly where their food comes from.
          </p>
        </div>

        <div className="lg:col-span-5">
          <Card className="p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-forest">
              Farm Location
            </p>
            <h3 className="mt-1 font-serif text-xl font-medium text-ink">
              Visit Densan Farm
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Open for scheduled livestock viewing and pre-ordered chilled meat pickup ({pickupHours}).
            </p>
            <div className="mt-4">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <MapPin className="h-4 w-4" />
                Open Farm Location in Google Maps
              </a>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
