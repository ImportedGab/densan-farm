import { useEffect, useRef, useState } from "react";
import { Wifi } from "lucide-react";
import { getNetworkConnection, isSlowConnection } from "@/lib/network";

export { isSlowConnection };

const DEFAULT_LAT = 10.91557;
const DEFAULT_LNG = 124.972297;
const SLOW_LOAD_TIMEOUT_MS = 4500;

export type MapViewMode = "satellite" | "map";

function parseCoords(mapsUrl: string): { lat: number; lng: number } {
  const match = mapsUrl.match(/(-?\d+\.\d+)[,\s+]+(-?\d+\.\d+)/);
  if (match) {
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }
  return { lat: DEFAULT_LAT, lng: DEFAULT_LNG };
}

function buildGoogleEmbedUrl(mapsUrl: string, mode: MapViewMode): string {
  const { lat, lng } = parseCoords(mapsUrl);
  const tParam = mode === "satellite" ? "h" : "m";

  // Standard Google Maps embed (`t=h` Satellite w/ labels, `t=m` Road Map) — clean UI without top-left "Open in Maps" card
  return `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&t=${tParam}&z=16&output=embed`;
}

interface FarmLocationMapProps {
  mapsUrl: string;
  mode: MapViewMode;
  userManuallySelected?: boolean;
  onAutoFallbackToMap?: (reason: string) => void;
  heightClassName?: string;
  /** Defers mounting the heavy Google Maps iframe until scrolled within 350px of viewport. */
  deferUntilVisible?: boolean;
}

export function FarmLocationMap({
  mapsUrl,
  mode,
  userManuallySelected = false,
  onAutoFallbackToMap,
  heightClassName = "h-[400px] sm:h-[480px] lg:h-[560px]",
  deferUntilVisible = true,
}: FarmLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 800, h: 520 });
  const [resizeEpoch, setResizeEpoch] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string>("");
  const [shouldMountIframe, setShouldMountIframe] = useState(!deferUntilVisible);

  // Defer Google Maps iframe until scrolled near viewport so initial mobile load stays fast
  useEffect(() => {
    if (!deferUntilVisible || shouldMountIframe) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldMountIframe(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountIframe(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [deferUntilVisible, shouldMountIframe]);

  // Keep Google Maps iframe synced to container size across desktop/tablet/mobile resizes
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;

      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      const dw = Math.abs(nextW - lastSizeRef.current.w);
      const dh = Math.abs(nextH - lastSizeRef.current.h);

      if (dw >= 40 || dh >= 40) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          lastSizeRef.current = { w: nextW, h: nextH };
          setResizeEpoch((n) => n + 1);
        }, 250);
      }
    });

    const initialRect = el.getBoundingClientRect();
    if (initialRect.width > 0 && initialRect.height > 0) {
      lastSizeRef.current = {
        w: Math.round(initialRect.width),
        h: Math.round(initialRect.height),
      };
    }

    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  // Listen for live network downgrades (e.g. 4G -> 3G/2G or Save-Data enabled)
  useEffect(() => {
    const conn = getNetworkConnection();
    if (!conn || typeof conn.addEventListener !== "function") return;

    function handleConnectionChange() {
      if (mode === "satellite" && !userManuallySelected && isSlowConnection()) {
        onAutoFallbackToMap?.(
          "Slow connection detected — switched to lighter Map view."
        );
      }
    }

    conn.addEventListener("change", handleConnectionChange);
    return () => {
      conn.removeEventListener("change", handleConnectionChange);
    };
  }, [mode, userManuallySelected, onAutoFallbackToMap]);

  const embedUrl = buildGoogleEmbedUrl(mapsUrl, mode);
  const iframeKey = `${mode}-${resizeEpoch}-${mapsUrl}`;
  const isLoaded = shouldMountIframe && loadedKey === iframeKey;

  // Watchdog: if Satellite takes > 4.5s to finish loading on a slow link, fall back to Map view
  useEffect(() => {
    if (!shouldMountIframe || mode !== "satellite" || userManuallySelected || isLoaded) {
      return;
    }

    const timer = setTimeout(() => {
      onAutoFallbackToMap?.(
        "Satellite view loaded slowly — switched to faster Map view."
      );
    }, SLOW_LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [
    shouldMountIframe,
    mode,
    userManuallySelected,
    isLoaded,
    iframeKey,
    onAutoFallbackToMap,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full shrink-0 overflow-hidden bg-sand/60 ${heightClassName}`}
    >
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-sand/75 text-ink-muted"
        >
          <Wifi className="h-5 w-5 animate-pulse text-forest" />
          <span className="font-mono text-xs">
            Loading Google {mode === "satellite" ? "Satellite" : "Map"}...
          </span>
        </div>
      )}

      {shouldMountIframe && (
        <iframe
          key={iframeKey}
          title={`Densan Farm Google ${mode === "satellite" ? "Satellite" : "Map"}`}
          src={embedUrl}
          width="100%"
          height="100%"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          onLoad={() => setLoadedKey(iframeKey)}
          className="absolute inset-0 block h-full w-full border-0"
          style={{ width: "100%", height: "100%", border: 0 }}
        />
      )}
    </div>
  );
}
