"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster, toast } from "sonner";
import { ReactLenis } from "lenis/react";
import { CookieConsent } from "@/components/consent/cookie-consent";

/** Tells the visitor when the connection drops and comes back, so failed actions aren't a mystery. */
function NetworkStatus() {
  React.useEffect(() => {
    const offline = () => toast.warning("You’re offline", { id: "network", description: "Some pages and forms won’t work until you reconnect.", duration: Infinity });
    const online = () => toast.success("Back online", { id: "network", description: "Your connection is working again.", duration: 3000 });
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, []);
  return null;
}

/** Marks the page as running: until then, globals.css shows any [data-reveal] content the animations would hide. */
function HydrationMark() {
  React.useEffect(() => {
    // scripts came late and the fallback already showed this content: leave it on screen, don't replay it
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      const started = el.getAnimations().some((a) => a instanceof CSSAnimation && a.animationName === "revora-reveal" && Number(a.currentTime) > 1200);
      if (!started) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) el.setAttribute("data-shown", "");
    });
    document.documentElement.setAttribute("data-hydrated", "");
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <ReactLenis root options={{ lerp: 0.1, duration: 1.2, smoothWheel: true }}>
        {children}
        {/* above the WhatsApp button, and on phones above the product page's sticky "Request samples" bar */}
        <Toaster richColors position="bottom-right" closeButton offset={{ bottom: 96, right: 24 }} mobileOffset={{ bottom: 164 }} />
        <NetworkStatus />
        <HydrationMark />
        <CookieConsent />
      </ReactLenis>
    </NextThemesProvider>
  );
}
