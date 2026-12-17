"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LockKeyhole, MessagesSquare, PhoneCall, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { ChatTab } from "@/components/support/chat-tab";
import { ContactTab } from "@/components/support/contact-tab";
import type { SupportUserInfo } from "@/components/support/support-shared";

interface SupportDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Notifies the floating widget that the unread count may have changed. */
  onUnreadRefresh?: () => void;
}

/** Login-required state shown to guests inside the support drawer. */
function SupportLockState({ nextPath }: { nextPath: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <div
        className="flex size-14 items-center justify-center rounded-full bg-muted"
        aria-hidden
      >
        <LockKeyhole className="size-6 text-muted-foreground" />
      </div>
      <p className="text-sm font-bold">برای استفاده از پشتیبانی وارد حساب کاربری شوید</p>
      <p className="max-w-xs text-caption">
        پس از ورود می‌توانید با کارشناسان بلو هوم گفتگوی آنلاین داشته باشید و درخواست تماس ثبت کنید.
      </p>
      <div className="flex w-full max-w-64 flex-col gap-2">
        <Button asChild className="min-h-11">
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>ورود به حساب</Link>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <Link href="/register">ایجاد حساب جدید</Link>
        </Button>
      </div>
    </div>
  );
}

function DrawerTabsSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4" aria-hidden>
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-4/5" />
      <Skeleton className="h-16 w-3/5" />
    </div>
  );
}

/**
 * Support center panel: bottom sheet on mobile (keyboard-friendly), right-side
 * panel on desktop. Two tabs — online chat and store contact request.
 */
export function SupportDrawer({ open, onOpenChange, onUnreadRefresh }: SupportDrawerProps) {
  const isMobile = useIsMobile();
  const [user, setUser] = useState<SupportUserInfo | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [nextPath, setNextPath] = useState("/");
  const [tab, setTab] = useState("chat");

  useEffect(() => {
    if (!open) return;
    setNextPath(window.location.pathname + window.location.search);
    let cancelled = false;
    setCheckingAuth(true);
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) setUser(data?.user ?? null);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const header = (variant: "sheet" | "drawer") =>
    variant === "sheet" ? (
      <SheetHeader className="shrink-0 space-y-1 border-b p-4 ps-12 text-start">
        <SheetTitle className="text-base font-bold text-foreground">
          مرکز پشتیبانی بلو هوم
        </SheetTitle>
        <SheetDescription className="text-caption text-muted-foreground">
          گفتگوی آنلاین با کارشناسان یا ثبت درخواست تماس تلفنی
        </SheetDescription>
      </SheetHeader>
    ) : (
      <DrawerHeader className="relative shrink-0 space-y-1 border-b p-4 text-start">
        <DrawerTitle className="text-base font-bold text-foreground">
          مرکز پشتیبانی بلو هوم
        </DrawerTitle>
        <DrawerDescription className="text-caption text-muted-foreground">
          گفتگوی آنلاین با کارشناسان یا ثبت درخواست تماس تلفنی
        </DrawerDescription>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="بستن پشتیبانی"
          className="absolute top-4 end-4 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      </DrawerHeader>
    );

  const body = (
    <>
      {header(isMobile ? "drawer" : "sheet")}
      <Tabs
        value={tab}
        onValueChange={setTab}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="mx-4 mt-3 grid w-auto shrink-0 grid-cols-2">
          <TabsTrigger value="chat" className="gap-1.5">
            <MessagesSquare className="size-4" aria-hidden />
            چت پشتیبانی
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-1.5">
            <PhoneCall className="size-4" aria-hidden />
            تماس با فروشگاه
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="chat"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          {checkingAuth ? (
            <DrawerTabsSkeleton />
          ) : user ? (
            <ChatTab user={user} onUnreadRefresh={onUnreadRefresh} />
          ) : (
            <SupportLockState nextPath={nextPath} />
          )}
        </TabsContent>

        <TabsContent
          value="contact"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          {checkingAuth ? (
            <DrawerTabsSkeleton />
          ) : user ? (
            <ContactTab user={user} />
          ) : (
            <SupportLockState nextPath={nextPath} />
          )}
        </TabsContent>
      </Tabs>
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="h-[85dvh] max-h-[85dvh]" dir="rtl">
          <div className="flex min-h-0 flex-1 flex-col">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        dir="rtl"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        {body}
      </SheetContent>
    </Sheet>
  );
}
