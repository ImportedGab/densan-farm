import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getFarmSettings, updateFarmSettings } from "@/services/settingsService";
import type { FarmSettings } from "@/types/database";

const EXPIRY_PRESETS = [
  { label: "Never expire (Manual only)", hours: 0 },
  { label: "24 hours (1 day)", hours: 24 },
  { label: "48 hours (2 days · Recommended)", hours: 48 },
  { label: "72 hours (3 days)", hours: 72 },
  { label: "7 days (168 hours)", hours: 168 },
] as const;

interface AdminSettingsTabProps {
  onSettingsUpdated?: (updated: FarmSettings) => void;
}

export function AdminSettingsTab({ onSettingsUpdated }: AdminSettingsTabProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [viber, setViber] = useState("");
  const [messengerUrl, setMessengerUrl] = useState("");
  const [email, setEmail] = useState("");
  const [pickupHours, setPickupHours] = useState("");
  const [deliveryAreas, setDeliveryAreas] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [reservationExpiryHours, setReservationExpiryHours] = useState("48");

  useEffect(() => {
    let active = true;
    void getFarmSettings()
      .then((s) => {
        if (!active) return;
        setPhone(s.phone);
        setViber(s.viber);
        setMessengerUrl(s.messenger_url);
        setEmail(s.email);
        setPickupHours(s.pickup_hours);
        setDeliveryAreas(s.delivery_areas);
        setGoogleMapsUrl(s.google_maps_url);
        setReservationExpiryHours(String(s.reservation_expiry_hours ?? 48));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setErrorMsg(null);

    try {
      const parsedExpiry = Math.max(
        0,
        Math.min(720, Math.round(Number(reservationExpiryHours) || 0))
      );
      const updated = await updateFarmSettings({
        phone,
        viber,
        messenger_url: messengerUrl,
        email,
        pickup_hours: pickupHours,
        delivery_areas: deliveryAreas,
        google_maps_url: googleMapsUrl,
        reservation_expiry_hours: parsedExpiry,
      });
      setReservationExpiryHours(String(updated.reservation_expiry_hours));
      onSettingsUpdated?.(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save farm settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Card className="h-64 animate-pulse bg-sand/40" />;
  }

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <h2 className="font-serif text-xl font-medium text-ink">
            Farm Contact &amp; Fulfillment Settings
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Leave any contact channel blank if you want to hide that button on the public website.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="set-phone"
              className="block text-xs font-medium text-ink-muted"
            >
              Farm Phone / SMS
            </label>
            <Input
              id="set-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+63 917 000 0000"
              className="mt-1.5 font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="set-viber"
              className="block text-xs font-medium text-ink-muted"
            >
              Viber Number
            </label>
            <Input
              id="set-viber"
              value={viber}
              onChange={(e) => setViber(e.target.value)}
              placeholder="+63 917 000 0000"
              className="mt-1.5 font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="set-messenger"
              className="block text-xs font-medium text-ink-muted"
            >
              Facebook Messenger URL
            </label>
            <Input
              id="set-messenger"
              value={messengerUrl}
              onChange={(e) => setMessengerUrl(e.target.value)}
              placeholder="https://m.me/densanfarm"
              className="mt-1.5"
            />
          </div>

          <div>
            <label
              htmlFor="set-email"
              className="block text-xs font-medium text-ink-muted"
            >
              Email Address
            </label>
            <Input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@densanfarm.com"
              className="mt-1.5"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-stone-hairline pt-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="set-hours"
              className="block text-xs font-medium text-ink-muted"
            >
              Farm Pickup Hours
            </label>
            <Input
              id="set-hours"
              value={pickupHours}
              onChange={(e) => setPickupHours(e.target.value)}
              placeholder="Monday – Sunday, 7:00 AM – 5:00 PM"
              className="mt-1.5"
            />
          </div>

          <div>
            <label
              htmlFor="set-maps"
              className="block text-xs font-medium text-ink-muted"
            >
              Google Maps Link
            </label>
            <Input
              id="set-maps"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
              className="mt-1.5"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="set-delivery"
              className="block text-xs font-medium text-ink-muted"
            >
              Local Delivery Areas &amp; Cold-Chain Notes
            </label>
            <Input
              id="set-delivery"
              value={deliveryAreas}
              onChange={(e) => setDeliveryAreas(e.target.value)}
              placeholder="Town Proper & nearby barangays"
              className="mt-1.5"
            />
          </div>
        </div>

        {/* Automatic Reservation Expiration */}
        <div className="space-y-3 border-t border-stone-hairline pt-4">
          <div>
            <h3 className="font-serif text-lg font-medium text-ink">
              Automatic Reservation Expiration
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              Reserved live animals automatically return to Available if not marked Sold within this window.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="set-expiry-preset"
                className="block text-xs font-medium text-ink-muted"
              >
                Reservation Window Preset
              </label>
              <select
                id="set-expiry-preset"
                value={
                  EXPIRY_PRESETS.some(
                    (p) => String(p.hours) === reservationExpiryHours
                  )
                    ? reservationExpiryHours
                    : "custom"
                }
                onChange={(e) => {
                  if (e.target.value !== "custom") {
                    setReservationExpiryHours(e.target.value);
                  }
                }}
                className="mt-1.5 h-10 w-full rounded-md border border-stone-border bg-card px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 cursor-pointer"
              >
                {EXPIRY_PRESETS.map((p) => (
                  <option key={p.hours} value={String(p.hours)}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Custom hours</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="set-expiry-hours"
                className="block text-xs font-medium text-ink-muted"
              >
                Hours Until Auto-Release (0 = Never)
              </label>
              <Input
                id="set-expiry-hours"
                type="number"
                min="0"
                max="720"
                step="1"
                value={reservationExpiryHours}
                onChange={(e) => setReservationExpiryHours(e.target.value)}
                className="mt-1.5 font-mono"
              />
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-medium text-[#A8531B]" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </Button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-forest">
              <CheckCircle2 className="h-4 w-4" />
              Settings updated
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}
