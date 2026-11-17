"use client";

/** Window-event names shared between client components. */
export const EV_CART_UPDATED = "marshall:cart-updated";
export const EV_FAV_UPDATED = "marshall:fav-updated";
export const EV_AUTH_UPDATED = "marshall:auth-updated";

export function dispatchEvent(name: string, detail?: unknown) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }
}
