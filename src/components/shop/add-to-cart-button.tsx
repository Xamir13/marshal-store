"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { EV_CART_UPDATED, dispatchEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

export function AddToCartButton({
  productId,
  disabled = false,
  className,
  size = "sm",
  label = "افزودن به سبد",
  compactLabel = "افزودن",
}: {
  productId: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default" | "lg";
  label?: string;
  /** Short Persian label used on very narrow cards (< sm). */
  compactLabel?: string;
}) {
  const { toast } = useToast();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  const add = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || state !== "idle") return;
    setState("loading");
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      if (res.status === 401) {
        setState("idle");
        toast({
          title: "ابتدا وارد حساب شوید",
          description: "برای افزودن به سبد خرید باید وارد حساب کاربری شوید",
        });
        window.location.href = "/login?next=%2Faccount%2Fcart";
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setState("idle");
        toast({ title: "خطا", description: data.error ?? "افزودن به سبد ناموفق بود", variant: "destructive" });
        return;
      }
      setState("done");
      dispatchEvent(EV_CART_UPDATED, { count: data.count });
      toast({ title: "به سبد خرید اضافه شد", description: "برای ثبت درخواست خرید به سبد بروید" });
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("idle");
      toast({ title: "خطای شبکه", variant: "destructive" });
    }
  };

  return (
    <Button
      type="button"
      size={size}
      onClick={add}
      disabled={disabled || state === "loading"}
      aria-label="افزودن به سبد خرید"
      className={cn("min-w-0", state === "done" && "bg-emerald-600 hover:bg-emerald-600", className)}
    >
      {state === "done" ? (
        <>
          <Check className="size-4 shrink-0" /> اضافه شد
        </>
      ) : (
        <>
          <ShoppingCart className="size-4 shrink-0" />
          {state === "loading" ? (
            "..."
          ) : (
            <>
              {/* Full label from sm up; compact label on narrow cards */}
              <span className="min-w-0 truncate sm:hidden">{compactLabel}</span>
              <span className="hidden min-w-0 truncate sm:inline">{label}</span>
            </>
          )}
        </>
      )}
    </Button>
  );
}
