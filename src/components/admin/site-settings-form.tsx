"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Loader2,
  Plus,
  RefreshCcw,
  TrendingUp,
  Trash2,
  Zap,
  BadgePercent,
  Heart,
  Percent,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface SettingsResponse {
  settings: {
    aboutUs: string | null;
    contactPhone: string | null;
    address: string | null;
    email: string | null;
    footerText: string | null;
    quickLinks: { title: string; href: string; icon?: string | null }[];
  };
  social: { id: string; platform: string; url: string; icon: string | null; sortOrder: number; isActive: boolean }[];
  guides: { id: string; title: string; content: string; sortOrder: number; isActive: boolean }[];
}

interface QuickLinkRow {
  id: string;
  title: string;
  href: string;
  icon: string; // "none" or an icon key
}

interface SocialRow {
  id: string;
  platform: string;
  url: string;
  icon: string | null;
  isActive: boolean;
}

interface GuideRow {
  id: string;
  title: string;
  content: string;
  sortOrder: string;
  isActive: boolean;
}

interface SettingsPayload {
  aboutUs: string | null;
  contactPhone: string | null;
  address: string | null;
  email: string | null;
  footerText: string | null;
  quickLinks: { title: string; href: string; icon?: string | null }[];
  social: { platform: string; url: string; icon: string | null; sortOrder: number; isActive: boolean }[];
  guides: { title: string; content: string; sortOrder: number; isActive: boolean }[];
}

const ICON_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "zap", label: "سرعت و انرژی", icon: Zap },
  { value: "trending-up", label: "روند صعودی", icon: TrendingUp },
  { value: "badge-percent", label: "نشان تخفیف", icon: BadgePercent },
  { value: "sparkles", label: "درخشش", icon: Sparkles },
  { value: "percent", label: "درصد", icon: Percent },
  { value: "heart", label: "علاقه‌مندی", icon: Heart },
];

const uid = () => Math.random().toString(36).slice(2);

/** Build the normalized payload that is sent to the server and used for dirty tracking. */
function buildPayload(state: {
  aboutUs: string;
  contactPhone: string;
  address: string;
  email: string;
  footerText: string;
  quickLinks: QuickLinkRow[];
  social: SocialRow[];
  guides: GuideRow[];
}): SettingsPayload {
  return {
    aboutUs: state.aboutUs.trim() || null,
    contactPhone: state.contactPhone.trim() || null,
    address: state.address.trim() || null,
    email: state.email.trim() || null,
    footerText: state.footerText.trim() || null,
    quickLinks: state.quickLinks
      .filter((link) => link.title.trim() || link.href.trim())
      .map((link) => ({
        title: link.title.trim(),
        href: link.href.trim(),
        icon: link.icon && link.icon !== "none" ? link.icon : null,
      })),
    social: state.social
      .filter((row) => row.platform.trim() || row.url.trim())
      .map((row, index) => ({
        platform: row.platform.trim(),
        url: row.url.trim(),
        icon: row.icon?.trim() || null,
        sortOrder: index,
        isActive: row.isActive,
      })),
    guides: state.guides
      .filter((row) => row.title.trim() || row.content.trim())
      .map((row) => ({
        title: row.title.trim(),
        content: row.content.trim(),
        sortOrder: Number.parseInt(row.sortOrder, 10) || 0,
        isActive: row.isActive,
      })),
  };
}

/** Client-side validation mirroring the server rules; returns a Persian error message or null. */
function validatePayload(payload: SettingsPayload): string | null {
  for (const link of payload.quickLinks) {
    if (link.title.length < 2) return "عنوان هر میانبر باید حداقل ۲ حرف باشد";
    if (!link.href) return "آدرس هر میانبر الزامی است";
  }
  for (const row of payload.social) {
    if (row.platform.length < 2) return "نام پلتفرم هر شبکه اجتماعی باید حداقل ۲ حرف باشد";
    if (row.url.length < 4) return "آدرس شبکه اجتماعی نامعتبر است";
  }
  for (const guide of payload.guides) {
    if (guide.title.length < 2) return "عنوان هر راهنما باید حداقل ۲ حرف باشد";
    if (guide.content.length < 10) return "متن هر راهنما باید حداقل ۱۰ حرف باشد";
  }
  return null;
}

export function SiteSettingsForm() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [aboutUs, setAboutUs] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [footerText, setFooterText] = useState("");
  const [quickLinks, setQuickLinks] = useState<QuickLinkRow[]>([]);
  const [social, setSocial] = useState<SocialRow[]>([]);
  const [guides, setGuides] = useState<GuideRow[]>([]);
  const [initialSnapshot, setInitialSnapshot] = useState("");

  const state = { aboutUs, contactPhone, address, email, footerText, quickLinks, social, guides };

  const currentSnapshot = JSON.stringify(buildPayload(state));

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "خطا در دریافت تنظیمات سایت");
      const data = payload as SettingsResponse;
      setAboutUs(data.settings.aboutUs ?? "");
      setContactPhone(data.settings.contactPhone ?? "");
      setAddress(data.settings.address ?? "");
      setEmail(data.settings.email ?? "");
      setFooterText(data.settings.footerText ?? "");
      setQuickLinks(
        (data.settings.quickLinks ?? []).map((link) => ({
          id: uid(),
          title: link.title,
          href: link.href,
          icon: link.icon ?? "none",
        }))
      );
      setSocial(
        (data.social ?? []).map((row) => ({
          id: row.id,
          platform: row.platform,
          url: row.url,
          icon: row.icon,
          isActive: row.isActive,
        }))
      );
      setGuides(
        (data.guides ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          content: row.content,
          sortOrder: String(row.sortOrder),
          isActive: row.isActive,
        }))
      );
      setInitialSnapshot(
        JSON.stringify(
          buildPayload({
            aboutUs: data.settings.aboutUs ?? "",
            contactPhone: data.settings.contactPhone ?? "",
            address: data.settings.address ?? "",
            email: data.settings.email ?? "",
            footerText: data.settings.footerText ?? "",
            quickLinks: (data.settings.quickLinks ?? []).map((link) => ({
              id: uid(),
              title: link.title,
              href: link.href,
              icon: link.icon ?? "none",
            })),
            social: (data.social ?? []).map((row) => ({
              id: row.id,
              platform: row.platform,
              url: row.url,
              icon: row.icon,
              isActive: row.isActive,
            })),
            guides: (data.guides ?? []).map((row) => ({
              id: row.id,
              title: row.title,
              content: row.content,
              sortOrder: String(row.sortOrder),
              isActive: row.isActive,
            })),
          })
        )
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "خطا در دریافت تنظیمات سایت");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = initialSnapshot !== currentSnapshot;

  const save = async () => {
    const payload = buildPayload(state);
    const validationError = validatePayload(payload);
    if (validationError) {
      toast({ title: "خطا در اعتبارسنجی", description: validationError, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok) throw new Error(result?.error ?? "ذخیره تنظیمات ناموفق بود");
      toast({ title: "تنظیمات ذخیره شد", description: "تغییرات در سایت عمومی اعمال شد" });
      await load();
    } catch (err) {
      toast({
        title: "خطا",
        description: err instanceof Error ? err.message : "ذخیره تنظیمات ناموفق بود",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- row helpers ---------------- */

  const updateQuickLink = (id: string, patch: Partial<QuickLinkRow>) =>
    setQuickLinks((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const updateSocial = (id: string, patch: Partial<SocialRow>) =>
    setSocial((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const updateGuide = (id: string, patch: Partial<GuideRow>) =>
    setGuides((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  if (loading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="در حال بارگذاری تنظیمات">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="py-6">
            <CardHeader>
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <Card className="py-6">
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-muted-foreground text-sm">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCcw aria-hidden="true" />
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Contact info */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>اطلاعات تماس و فروشگاه</CardTitle>
          <CardDescription>این اطلاعات در فوتر و صفحه تماس سایت نمایش داده می‌شود</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact-phone">شماره تماس فروشگاه</Label>
              <Input
                id="contact-phone"
                dir="ltr"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="021-XXXXXXXX"
                className="text-left"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contact-email">ایمیل</Label>
              <Input
                id="contact-email"
                dir="ltr"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="info@example.com"
                className="text-left"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label htmlFor="contact-address">آدرس فروشگاه</Label>
              <Input
                id="contact-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="آدرس کامل فروشگاه"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label htmlFor="footer-text">متن فوتر سایت</Label>
              <Textarea
                id="footer-text"
                rows={3}
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                placeholder="متن کوتاه معرفی فروشگاه برای نمایش در فوتر"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* About us */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>درباره ما</CardTitle>
          <CardDescription>متن صفحه «درباره ما» در سایت عمومی</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Textarea
            rows={8}
            value={aboutUs}
            onChange={(e) => setAboutUs(e.target.value)}
            placeholder="داستان فروشگاه، سابقه فعالیت و تخصص شما را اینجا بنویسید..."
            aria-label="متن درباره ما"
          />
          <p className="text-muted-foreground text-xs">
            هر خط جدید به شکل یک پاراگراف جداگانه در سایت نمایش داده می‌شود
          </p>
        </CardContent>
      </Card>

      {/* Quick links */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>میانبرهای صفحه اصلی (دسترسی سریع)</CardTitle>
          <CardDescription>ترتیب نمایش این میانبرها بر اساس ترتیب ردیف‌های زیر است</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {quickLinks.length === 0 ? (
            <p className="text-muted-foreground text-sm">هیچ میانبری ثبت نشده است</p>
          ) : (
            quickLinks.map((row, index) => (
              <div key={row.id} className="grid grid-cols-1 items-end gap-2 rounded-lg border p-3 md:grid-cols-[1fr_1fr_11rem_auto]">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`ql-title-${row.id}`}>عنوان</Label>
                  <Input
                    id={`ql-title-${row.id}`}
                    value={row.title}
                    onChange={(e) => updateQuickLink(row.id, { title: e.target.value })}
                    placeholder="مثلاً پیشنهاد شگفت‌انگیز"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`ql-href-${row.id}`}>آدرس مقصد</Label>
                  <Input
                    id={`ql-href-${row.id}`}
                    value={row.href}
                    onChange={(e) => updateQuickLink(row.id, { href: e.target.value })}
                    placeholder="مثلاً /daily-deals"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>آیکون</Label>
                  <Select
                    value={row.icon || "none"}
                    onValueChange={(value) => updateQuickLink(row.id, { icon: value })}
                  >
                    <SelectTrigger aria-label={`آیکون میانبر ${index + 1}`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون آیکون</SelectItem>
                      {ICON_OPTIONS.map((option) => {
                        const Icon = option.icon;
                        return (
                          <SelectItem key={option.value} value={option.value}>
                            <span className="flex items-center gap-2">
                              <Icon className="size-4" aria-hidden="true" />
                              {option.label}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive"
                  aria-label={`حذف میانبر ${row.title || `شماره ${index + 1}`}`}
                  onClick={() => setQuickLinks((prev) => prev.filter((r) => r.id !== row.id))}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              setQuickLinks((prev) => [...prev, { id: uid(), title: "", href: "", icon: "none" }])
            }
          >
            <Plus aria-hidden="true" />
            افزودن میانبر
          </Button>
        </CardContent>
      </Card>

      {/* Social links */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>شبکه‌های اجتماعی</CardTitle>
          <CardDescription>حساب‌های فروشگاه در شبکه‌های اجتماعی و سایت‌های دیگر</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {social.length === 0 ? (
            <p className="text-muted-foreground text-sm">هیچ شبکه اجتماعی ثبت نشده است</p>
          ) : (
            social.map((row, index) => (
              <div
                key={row.id}
                className="grid grid-cols-1 items-end gap-2 rounded-lg border p-3 md:grid-cols-[1fr_1.4fr_auto_auto]"
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`social-platform-${row.id}`}>نام پلتفرم</Label>
                  <Input
                    id={`social-platform-${row.id}`}
                    value={row.platform}
                    onChange={(e) => updateSocial(row.id, { platform: e.target.value })}
                    placeholder="instagram / telegram / whatsapp / aparat / website"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`social-url-${row.id}`}>آدرس</Label>
                  <Input
                    id={`social-url-${row.id}`}
                    dir="ltr"
                    value={row.url}
                    onChange={(e) => updateSocial(row.id, { url: e.target.value })}
                    placeholder="https://..."
                    className="text-left"
                  />
                </div>
                <div className="flex items-center gap-2 pb-1">
                  <Switch
                    id={`social-active-${row.id}`}
                    checked={row.isActive}
                    onCheckedChange={(next) => updateSocial(row.id, { isActive: next })}
                    aria-label={`نمایش ${row.platform || "شبکه اجتماعی"} در سایت`}
                  />
                  <Label htmlFor={`social-active-${row.id}`} className="cursor-pointer text-xs">
                    {row.isActive ? "نمایش در سایت" : "پنهان"}
                  </Label>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive"
                  aria-label={`حذف ${row.platform || "شبکه اجتماعی"}`}
                  onClick={() => setSocial((prev) => prev.filter((r) => r.id !== row.id))}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              setSocial((prev) => [
                ...prev,
                { id: uid(), platform: "", url: "", icon: null, isActive: true },
              ])
            }
          >
            <Plus aria-hidden="true" />
            افزودن شبکه اجتماعی
          </Button>
        </CardContent>
      </Card>

      {/* Buying guides */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>راهنمای خرید</CardTitle>
          <CardDescription>هر مورد یک بخش مستقل در صفحه راهنمای خرید است</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {guides.length === 0 ? (
            <p className="text-muted-foreground text-sm">هیچ راهنمایی ثبت نشده است</p>
          ) : (
            guides.map((row, index) => (
              <div key={row.id} className="flex flex-col gap-3 rounded-lg border p-3">
                <div className="grid grid-cols-1 items-end gap-2 md:grid-cols-[1fr_6rem_auto_auto]">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`guide-title-${row.id}`}>عنوان</Label>
                    <Input
                      id={`guide-title-${row.id}`}
                      value={row.title}
                      onChange={(e) => updateGuide(row.id, { title: e.target.value })}
                      placeholder="مثلاً راهنمای انتخاب سایز مناسب"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`guide-sort-${row.id}`}>ترتیب</Label>
                    <Input
                      id={`guide-sort-${row.id}`}
                      type="number"
                      dir="ltr"
                      min={0}
                      value={row.sortOrder}
                      onChange={(e) => updateGuide(row.id, { sortOrder: e.target.value })}
                      className="text-center"
                      aria-label={`ترتیب نمایش راهنما ${index + 1}`}
                    />
                  </div>
                  <div className="flex items-center gap-2 pb-1">
                    <Switch
                      id={`guide-active-${row.id}`}
                      checked={row.isActive}
                      onCheckedChange={(next) => updateGuide(row.id, { isActive: next })}
                      aria-label={`نمایش راهنما ${row.title || `شماره ${index + 1}`} در سایت`}
                    />
                    <Label htmlFor={`guide-active-${row.id}`} className="cursor-pointer text-xs">
                      {row.isActive ? "نمایش" : "پنهان"}
                    </Label>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    aria-label={`حذف راهنما ${row.title || `شماره ${index + 1}`}`}
                    onClick={() => setGuides((prev) => prev.filter((r) => r.id !== row.id))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`guide-content-${row.id}`}>متن راهنما</Label>
                  <Textarea
                    id={`guide-content-${row.id}`}
                    rows={4}
                    value={row.content}
                    onChange={(e) => updateGuide(row.id, { content: e.target.value })}
                    placeholder="متن کامل این بخش از راهنمای خرید را بنویسید..."
                  />
                </div>
              </div>
            ))
          )}
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() =>
              setGuides((prev) => [
                ...prev,
                { id: uid(), title: "", content: "", sortOrder: String(prev.length), isActive: true },
              ])
            }
          >
            <Plus aria-hidden="true" />
            افزودن راهنما
          </Button>
        </CardContent>
      </Card>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:-mx-6 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm">
            {dirty ? (
              <>
                <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />
                <span className="font-medium">تغییرات ذخیره‌نشده دارید</span>
              </>
            ) : (
              <span className="text-muted-foreground">همه تغییرات ذخیره شده است</span>
            )}
          </span>
          <Button size="lg" disabled={!dirty || saving} onClick={() => void save()}>
            {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            ذخیره همه تغییرات
          </Button>
        </div>
      </div>
    </div>
  );
}
