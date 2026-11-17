import type { Metadata } from "next";
import { requirePageUser } from "@/lib/auth";
import { CartView } from "@/components/account/cart-view";

export const metadata: Metadata = {
  title: "سبد خرید",
};

/** Quote cart page: thin server wrapper around the client cart view. */
export default async function CartPage() {
  await requirePageUser("/account/cart");
  return <CartView />;
}
