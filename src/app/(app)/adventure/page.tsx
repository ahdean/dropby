import type { Metadata } from "next";
import { Suspense } from "react";
import { AdventureScreen } from "@/components/adventure/AdventureScreen";

export const metadata: Metadata = { title: "Adventures" };

// Rendered in the browser once the session is known; see (app)/layout.tsx.
export const instant = false;

export default function AdventurePage() {
  return (
    <Suspense fallback={null}>
      <AdventureScreen />
    </Suspense>
  );
}
