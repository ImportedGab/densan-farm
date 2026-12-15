import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getFarmSettings } from "@/services/settingsService";
import type { FarmSettings } from "@/types/database";

export function AboutPage() {
  const [settings, setSettings] = useState<FarmSettings | null>(null);

  useEffect(() => {
    void getFarmSettings().then(setSettings);
  }, []);

  const pickupHours =
    settings?.pickup_hours?.trim() || "Monday – Sunday, 7:00 AM – 5:00 PM";
  const mapsUrl = settings?.google_maps_url?.trim() || "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 md:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="mt-4 space-y-4">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta">
          Our Story
        </p>
        <h1 className="font-serif text-3xl font-medium text-ink sm:text-4xl">
          About Densan Farm
        </h1>
        <p className="text-base leading-relaxed text-ink-muted">
          Densan Farm is a family-run farm raising healthy cattle, hogs, goats, and poultry alongside freshly butchered, vacuum-sealed meats. We keep our inventory transparent so local buyers and resellers always know what is ready at the barn.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Card className="p-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-forest">
            Animal Care &amp; Health
          </p>
          <h2 className="mt-1 font-serif text-xl font-medium text-ink">
            Clean Pens &amp; Recorded Vaccines
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Every live animal is raised with clean water, balanced feed, and documented deworming and vaccination schedules before release.
          </p>
        </Card>

        <Card className="p-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
            Visit Us
          </p>
          <h2 className="mt-1 font-serif text-xl font-medium text-ink">
            Farm Gate Pickup
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {pickupHours}. Open for scheduled livestock viewing and pre-ordered chilled meat collection.
          </p>
          {mapsUrl && (
            <div className="mt-4">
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
      </div>
    </div>
  );
}
