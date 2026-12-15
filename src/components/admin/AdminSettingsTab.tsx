import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getFarmSettings, updateFarmSettings } from "@/services/settingsService";

export function AdminSettingsTab() {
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
      await updateFarmSettings({
        phone,
        viber,
        messenger_url: messengerUrl,
        email,
        pickup_hours: pickupHours,
        delivery_areas: deliveryAreas,
        google_maps_url: googleMapsUrl,
      });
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
