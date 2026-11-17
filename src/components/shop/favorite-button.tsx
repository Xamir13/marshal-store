"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { EV_FAV_UPDATED, dispatchEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

// Shared per-page-load cache so N cards trigger a single /api/favorites call.
let favoritesPromise: Promise<Set<string>> | null = null;

function loadFavorites(): Promise<Set<string>> {
  if (!favoritesPromise) {
    favoritesPromise = fetch("/api/favorites", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => new Set<string>(data.productIds ?? []))
      .catch(() => new Set<string>());
  }
  return favoritesPromise;
}

function invalidateFavoritesCache() {
  favoritesPromise = null;
}

export function FavoriteButton({
  productId,
  className,
  showLabel = false,
}: {
  productId: string;
  className?: string;
  showLabel?: boolean;
}) {
  const { toast } = useToast();
  const [favorited, setFavorited] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadFavorites().then((set) => {
      if (cancelled) return;
      setFavorited(set.has(productId));
      setChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.status === 401) {
        toast({
          title: "ابتدا وارد حساب شوید",
          description: "برای ذخیره علاقه‌مندی‌ها باید وارد حساب کاربری شوید",
        });
        window.location.href = "/login?next=%2Faccount%2Ffavorites";
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "خطا", description: data.error ?? "عملیات ناموفق بود", variant: "destructive" });
        return;
      }
      setFavorited(data.favorited);
      invalidateFavoritesCache();
      dispatchEvent(EV_FAV_UPDATED);
      toast({
        title: data.favorited ? "به علاقه‌مندی‌ها اضافه شد" : "از علاقه‌مندی‌ها حذف شد",
      });
    } catch {
      toast({ title: "خطای شبکه", variant: "destructive" });
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size={showLabel ? "sm" : "icon"}
      onClick={toggle}
      aria-pressed={favorited}
      aria-label={favorited ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      className={cn(
        "bg-white/90 backdrop-blur transition-colors",
        showLabel && "gap-1.5 rounded-full px-3",
        className
      )}
    >
      <Heart
        className={cn(
          "size-4 transition-colors",
          favorited && checked ? "fill-brand-red text-brand-red" : "text-muted-foreground"
        )}
      />
      {showLabel && <span>{favorited ? "ذخیره شد" : "ذخیره"}</span>}
    </Button>
  );
}
