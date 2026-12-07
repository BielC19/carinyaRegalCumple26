"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/src/lib/supabaseClient";

const VAPID_PUBLIC_KEY =
  "BC8DHzwtc_W-1QSsA615mgHKKFBM5MO1nwhyUngyLmBw1nLURUWbRzIyEas96W0mxDUqFUUbw6avcsvynPaL7_Y";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function NotificationPrompt() {
  const [showButton, setShowButton] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      return;
    }

    if (Notification.permission === "default") {
      setShowButton(true);
    }
  }, []);

  const handleEnable = async () => {
    try {
      setStatus("saving");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setShowButton(false);
        setStatus("idle");
        return;
      }

      const swPath = window.location.pathname.startsWith("/carinyaRegalCumple26")
        ? "/carinyaRegalCumple26/sw.js"
        : "/sw.js";

      const registration = await navigator.serviceWorker.register(swPath);
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      const subJson = subscription.toJSON();
      await supabase.from("push_subscriptions").upsert(
        {
          endpoint: subJson.endpoint,
          subscription: subJson,
        },
        { onConflict: "endpoint" }
      );

      setStatus("done");
      setTimeout(() => setShowButton(false), 2000);
    } catch (err) {
      console.error("Error activant notificacions:", err);
      setStatus("idle");
    }
  };

  if (!showButton) return null;

  return (
    <button
      onClick={handleEnable}
      disabled={status === "saving"}
      className="fixed bottom-4 right-4 z-50 rounded-full bg-pink-600/90 hover:bg-pink-500 text-white text-xs font-mono px-3.5 py-2 shadow-lg backdrop-blur transition-all cursor-pointer"
    >
      {status === "saving"
        ? "Activant..."
        : status === "done"
        ? "Avisos activats! 💛"
        : "🔔 Activar avisos"}
    </button>
  );
}
