"use client";

import { useState } from "react";
import { checkEventServices, type ServiceStatus } from "@/app/(app)/event-search-actions";
import { checkGooglePlaces } from "@/app/(app)/place-search-actions";
import { Button } from "@/components/ui/Button";
import { PixelIcon } from "@/components/ui/PixelIcon";

const LOOK: Record<ServiceStatus["state"], { icon: "check" | "x" | "clock"; tone: string; word: string }> = {
  ok: { icon: "check", tone: "text-join", word: "Working" },
  off: { icon: "clock", tone: "text-ink-faint", word: "Not set up" },
  error: { icon: "x", tone: "text-danger", word: "Not working" },
};

/**
 * "Check services": is each outside service behind place suggestions and
 * Events working? Google, Ticketmaster and SeatGeek (which need keys in
 * Vercel) and the local calendars (which don't). Shows this month's Google
 * searches against wheet's limit, too. The check itself costs nothing.
 */
export function ServicesCheck() {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ServiceStatus[] | null>(null);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);

  const run = async () => {
    setBusy(true);
    try {
      const [google, events] = await Promise.all([checkGooglePlaces(), checkEventServices()]);
      setResults([{ name: "Google Maps (places)", state: google.state, detail: google.detail }, ...events]);
      setUsage(google.usage);
    } catch {
      setResults([{ name: "Check", state: "error", detail: "The check itself failed. Try again in a moment." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-[17px] text-ink-faint">
        Place suggestions and Events use a few outside services. Check that each one works (the check costs nothing).
      </p>
      <Button variant="dark" icon="globe" busy={busy} onClick={() => void run()}>
        Check services
      </Button>
      {results && (
        <ul className="slot divide-y-2 divide-black" aria-label="Services">
          {results.map((service) => {
            const look = LOOK[service.state];
            return (
              <li key={service.name} className="flex items-start gap-3 px-3 py-2">
                <PixelIcon name={look.icon} size={15} className={`mt-1 shrink-0 ${look.tone}`} />
                <span className="min-w-0">
                  <span className="text-ink">
                    {service.name} <span className={`text-[16px] ${look.tone}`}>· {look.word}</span>
                  </span>
                  <span className="block break-words text-[16px] text-ink-dim">{service.detail}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {usage && (
        <p className="text-[17px] text-ink-dim">
          Google place searches this month: <span className="text-ink">{usage.used}</span> of {usage.limit}. wheet stops at {usage.limit}, inside Google&apos;s
          1,000 free a month, and starts again on the 1st.
        </p>
      )}
    </div>
  );
}
