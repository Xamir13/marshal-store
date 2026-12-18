"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function decodeApplicationServerKey(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function PushNotificationSetup() {
  const [supported, setSupported] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let active = true;
    async function checkSupport() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (active) setSupported(false);
        return;
      }

      try {
        const keyResponse = await fetch("/api/push", { cache: "no-store" });
        const keyData = await keyResponse.json();
        if (active) {
          setConfigured(Boolean(keyData.publicKey));
          setPermission(Notification.permission);
        }

        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager.getSubscription();
        if (active && subscription && Notification.permission === "granted") {
          setEnabled(true);
          // Keep the server copy in sync when a user returns on an existing device.
          void fetch("/api/push", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(subscription.toJSON()),
          });
        }
      } catch {
        if (active) setFeedback("وضعیت اعلان‌ها دریافت نشد؛ اتصال را بررسی کنید.");
      }
    }

    void checkSupport();
    return () => {
      active = false;
    };
  }, []);

  async function toggleNotifications() {
    setBusy(true);
    setFeedback("");
    try {
      if (enabled) {
        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await fetch("/api/push", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
          await subscription.unsubscribe();
        }
        setEnabled(false);
        setFeedback("اعلان‌های این دستگاه غیرفعال شد.");
        return;
      }

      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== "granted") {
        setFeedback(
          nextPermission === "denied"
            ? "اجازهٔ اعلان در تنظیمات مرورگر مسدود شده است."
            : "برای فعال‌سازی، اجازهٔ نمایش اعلان را انتخاب کنید."
        );
        return;
      }

      const keyResponse = await fetch("/api/push", { cache: "no-store" });
      const keyData = await keyResponse.json();
      if (!keyResponse.ok || !keyData.publicKey) {
        throw new Error("کلید اعلان سرور تنظیم نشده است.");
      }

      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const applicationServerKey = decodeApplicationServerKey(keyData.publicKey);
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as BufferSource,
        }));

      const response = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "ثبت اعلان روی این دستگاه ناموفق بود.");

      setEnabled(true);
      setFeedback("اعلان‌های بلو هوم روی این دستگاه فعال شد.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "فعال‌سازی اعلان‌ها ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  if (!supported) return null;

  return (
    <div className="my-4 flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          {enabled ? <Bell className="size-5" aria-hidden /> : <BellOff className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold">اعلان‌های فوری بلو هوم</p>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            دریافت اعلان درخواست‌ها، پاسخ فروشگاه و پیام‌های پشتیبانی روی این دستگاه.
          </p>
          {feedback ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground" role="status">{feedback}</p>
          ) : permission === "denied" ? (
            <p className="mt-1 text-xs text-amber-700">اجازهٔ اعلان در مرورگر مسدود است.</p>
          ) : null}
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant={enabled ? "outline" : "default"}
        disabled={busy || (!configured && !enabled)}
        onClick={() => void toggleNotifications()}
        className="shrink-0"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
        {enabled ? "غیرفعال‌سازی این دستگاه" : "فعال‌سازی اعلان‌ها"}
      </Button>
    </div>
  );
}
