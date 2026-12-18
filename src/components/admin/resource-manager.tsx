"use client";

import { useEffect, useMemo, useState } from "react";
import { createElement } from "react";
import Image from "next/image";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  PackageOpen,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

import { MediaUpload } from "@/components/admin/media-upload";
import { MultiImageManager } from "@/components/admin/multi-image-manager";
import { ProductImage } from "@/components/shop/product-image";
import {
  ProductMainImageManager,
  type ProductImagePatch,
} from "@/components/admin/product-main-image";
import {
  CATEGORY_ICON_OPTIONS,
  getCategoryIcon,
} from "@/components/site/category-icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                                  Types                                     */
/* -------------------------------------------------------------------------- */

export interface FieldDef {
  name: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "number"
    | "switch"
    | "select"
    | "icon"
    | "image"
    | "video"
    | "media"
    | "images"
    | "specs"
    | "features"
    | "date"
    | "product-image";
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  dynamicOptions?: "brands" | "categories";
  /** For select fields: exclude the currently-edited item from the options. */
  excludeSelf?: boolean;
  required?: boolean;
  hideInTable?: boolean;
}

export interface ColumnDef {
  name: string;
  label: string;
  type?: "text" | "icon" | "image" | "product-image" | "switch" | "badge" | "number";
}

export interface ResourceManagerProps {
  resource: string;
  title: string;
  subtitle?: string;
  singular?: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  /** Shows up/down reorder buttons that swap «ترتیب نمایش» with the adjacent row. */
  reorderable?: boolean;
  transformSave?: (data: Record<string, any>) => Record<string, any>;
  transformLoad?: (item: Record<string, any>) => Record<string, any>;
}

interface Option {
  value: string;
  label: string;
}

/* -------------------------------------------------------------------------- */
/*                                 Helpers                                    */
/* -------------------------------------------------------------------------- */

const PAGE_SIZE = 10;
const NONE_VALUE = "__none__";
const FULL_SPAN_TYPES = new Set(["textarea", "images", "specs", "features", "product-image"]);

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
function faNum(value: unknown): string {
  return String(value ?? "").replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function emptyFor(type: FieldDef["type"]): unknown {
  switch (type) {
    case "switch":
      return false;
    case "number":
      return 0;
    case "images":
    case "specs":
    case "features":
      return [];
    case "image":
    case "video":
    case "media":
    case "product-image":
      return null;
    default:
      return "";
  }
}

/** Resolves dotted paths like "brand?.title" safely. */
function resolvePath(item: Record<string, any> | null | undefined, path: string): unknown {
  if (!item) return undefined;
  const parts = path.split(".").map((p) => p.replace(/\?/g, ""));
  let current: any = item;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/* -------------------------------------------------------------------------- */
/*                        Inline editors (specs/features)                      */
/* -------------------------------------------------------------------------- */

function SpecsEditor({
  value,
  onChange,
  disabled,
}: {
  value: unknown;
  onChange: (rows: { key: string; value: string }[]) => void;
  disabled?: boolean;
}) {
  const rows: { key: string; value: string }[] = Array.isArray(value)
    ? value.map((r: any) => ({ key: String(r?.key ?? ""), value: String(r?.value ?? "") }))
    : [];

  function updateRow(index: number, patch: Partial<{ key: string; value: string }>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeRow(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  if (rows.length === 0) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([{ key: "", value: "" }])}
        disabled={disabled}
      >
        <Plus className="size-3.5" aria-hidden />
        افزودن مشخصه
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="flex items-start gap-2">
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              value={row.key}
              onChange={(e) => updateRow(index, { key: e.target.value })}
              placeholder="عنوان مشخصه"
              disabled={disabled}
              aria-label={`عنوان مشخصه ردیف ${index + 1}`}
            />
            <Input
              value={row.value}
              onChange={(e) => updateRow(index, { value: e.target.value })}
              placeholder="مقدار"
              disabled={disabled}
              aria-label={`مقدار مشخصه ردیف ${index + 1}`}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mt-0.5 shrink-0 text-destructive hover:bg-brand-red-soft hover:text-destructive"
            onClick={() => removeRow(index)}
            disabled={disabled}
            aria-label={`حذف مشخصه ردیف ${index + 1}`}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...rows, { key: "", value: "" }])}
        disabled={disabled}
      >
        <Plus className="size-3.5" aria-hidden />
        افزودن مشخصه
      </Button>
    </div>
  );
}

function FeaturesEditor({
  value,
  onChange,
  disabled,
}: {
  value: unknown;
  onChange: (items: string[]) => void;
  disabled?: boolean;
}) {
  const items: string[] = Array.isArray(value) ? value.map((v) => String(v ?? "")) : [];

  if (items.length === 0) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([""])}
        disabled={disabled}
      >
        <Plus className="size-3.5" aria-hidden />
        افزودن ویژگی
      </Button>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={item}
            onChange={(e) => onChange(items.map((v, i) => (i === index ? e.target.value : v)))}
            placeholder="مثلاً دارای موتور کم‌مصرف اینورتر"
            disabled={disabled}
            aria-label={`ویژگی ردیف ${index + 1}`}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 text-destructive hover:bg-brand-red-soft hover:text-destructive"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            disabled={disabled}
            aria-label={`حذف ویژگی ردیف ${index + 1}`}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...items, ""])}
        disabled={disabled}
      >
        <Plus className="size-3.5" aria-hidden />
        افزودن ویژگی
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Field renderer                                */
/* -------------------------------------------------------------------------- */

/** Searchable lucide icon picker for category icons (curated registry). */
function IconPicker({
  value,
  onChange,
  disabled,
}: {
  value: unknown;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const current = typeof value === "string" ? value : "";

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return CATEGORY_ICON_OPTIONS;
    return CATEGORY_ICON_OPTIONS.filter(
      (option) => option.label.includes(term) || option.value.includes(term)
    );
  }, [search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start gap-2 font-normal"
          disabled={disabled}
          aria-haspopup="listbox"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-brand-blue-soft text-brand-blue">
            {createElement(getCategoryIcon(current || null), {
              className: "size-4",
              "aria-hidden": true,
            })}
          </span>
          <span className="truncate" dir="ltr">
            {current || "انتخاب آیکون"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-3" align="start">
        <Input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="جستجوی آیکون..."
          aria-label="جستجوی آیکون"
        />
        <div className="blue-home-scrollbar mt-2 grid max-h-64 grid-cols-4 gap-1 overflow-y-auto">
          {filtered.map((option) => {
            const OptionIcon = getCategoryIcon(option.value);
            const selected = option.value === current;
            return (
              <button
                key={option.value}
                type="button"
                title={option.label}
                aria-pressed={selected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg border border-transparent p-2 transition-colors hover:bg-accent",
                  selected && "border-primary bg-accent"
                )}
              >
                <OptionIcon className="size-4" aria-hidden />
                <span className="line-clamp-1 text-[10px] leading-tight">{option.label}</span>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="col-span-4 py-6 text-center text-caption">آیکونی یافت نشد</p>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          disabled={disabled}
          onClick={() => {
            onChange("");
            setOpen(false);
          }}
        >
          بدون آیکون
        </Button>
      </PopoverContent>
    </Popover>
  );
}

interface FieldRendererProps {
  field: FieldDef;
  value: unknown;
  error?: string;
  disabled?: boolean;
  options?: Option[];
  optionsLoading?: boolean;
  /** Whole form state — needed by composite fields (product main image). */
  form?: Record<string, any>;
  /** Patch several form fields at once (mainImage + originalImage + bgRemoved). */
  onPatch?: (patch: ProductImagePatch) => void;
  onChange: (value: unknown) => void;
}

function RequiredMark() {
  return (
    <>
      <span className="text-destructive" aria-hidden>
        *
      </span>
      <span className="sr-only">الزامی</span>
    </>
  );
}

function FieldRenderer({
  field,
  value,
  error,
  disabled,
  options,
  optionsLoading,
  form,
  onPatch,
  onChange,
}: FieldRendererProps) {
  const fieldId = `field-${field.name}`;
  const describedBy = error ? `${fieldId}-error` : field.hint ? `${fieldId}-hint` : undefined;

  if (field.type === "product-image") {
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label>
          {field.label}
          {field.required && <RequiredMark />}
        </Label>
        <ProductMainImageManager
          processedUrl={typeof value === "string" && value ? value : null}
          originalUrl={
            form && typeof form.originalImage === "string" && form.originalImage
              ? form.originalImage
              : null
          }
          bgRemoved={Boolean(form?.bgRemoved)}
          disabled={disabled}
          onChange={(patch) => onPatch?.(patch)}
        />
        {error && (
          <p id={`${fieldId}-error`} className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (field.type === "switch") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/40 px-3 py-2.5">
        <div className="space-y-0.5">
          <Label htmlFor={fieldId}>{field.label}</Label>
          {field.hint && <p className="text-caption">{field.hint}</p>}
        </div>
        <Switch
          id={fieldId}
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(checked)}
          disabled={disabled}
          aria-label={field.label}
        />
      </div>
    );
  }

  return (
    <div className={cn("space-y-1.5", FULL_SPAN_TYPES.has(field.type) && "sm:col-span-2")}>
      {field.type === "image" || field.type === "video" || field.type === "media" ? (
        <>
          <Label>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          <MediaUpload
            value={typeof value === "string" && value ? value : null}
            onChange={onChange}
            accept={field.type === "image" ? "image" : field.type === "video" ? "video" : "both"}
            hint={field.hint}
          />
        </>
      ) : field.type === "images" ? (
        <>
          <Label>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          <MultiImageManager
            value={Array.isArray(value) ? (value as string[]) : []}
            onChange={(urls) => onChange(urls)}
          />
        </>
      ) : field.type === "specs" ? (
        <>
          <Label>{field.label}</Label>
          <SpecsEditor value={value} onChange={onChange} disabled={disabled} />
        </>
      ) : field.type === "features" ? (
        <>
          <Label>{field.label}</Label>
          <FeaturesEditor value={value} onChange={onChange} disabled={disabled} />
        </>
      ) : field.type === "textarea" ? (
        <>
          <Label htmlFor={fieldId}>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          <Textarea
            id={fieldId}
            rows={4}
            value={String(value ?? "")}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
          />
        </>
      ) : field.type === "icon" ? (
        <>
          <Label htmlFor={fieldId}>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          <IconPicker value={value} onChange={onChange} disabled={disabled} />
        </>
      ) : field.type === "select" ? (
        <>
          <Label htmlFor={fieldId}>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          {optionsLoading ? (
            <p className="text-caption">در حال بارگذاری گزینه‌ها...</p>
          ) : (
            <Select
              value={value !== undefined && value !== null && String(value) !== "" ? String(value) : NONE_VALUE}
              onValueChange={(selected) => onChange(selected === NONE_VALUE ? "" : selected)}
              disabled={disabled}
            >
              <SelectTrigger
                id={fieldId}
                className="w-full"
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
              >
                <SelectValue placeholder="انتخاب کنید" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>
                  {field.dynamicOptions === "brands"
                    ? "بدون برند"
                    : field.dynamicOptions === "categories"
                      ? "بدون دسته‌بندی"
                      : "بدون انتخاب"}
                </SelectItem>
                {(options ?? field.options ?? []).map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </>
      ) : (
        <>
          <Label htmlFor={fieldId}>
            {field.label}
            {field.required && <RequiredMark />}
          </Label>
          <Input
            id={fieldId}
            type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
            dir={field.type === "number" || field.type === "date" || field.name === "slug" ? "ltr" : undefined}
            value={String(value ?? "")}
            onChange={(e) => {
              if (field.type === "number") {
                onChange(e.target.value === "" ? "" : Number(e.target.value));
              } else {
                onChange(e.target.value);
              }
            }}
            placeholder={field.placeholder}
            disabled={disabled}
            min={field.type === "number" ? 0 : undefined}
            step={field.type === "number" ? 1 : undefined}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
          />
        </>
      )}

      {field.hint && field.type !== "image" && field.type !== "video" && field.type !== "media" && (
        <p id={`${fieldId}-hint`} className="text-caption">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Resource manager                              */
/* -------------------------------------------------------------------------- */

export function ResourceManager({
  resource,
  title,
  subtitle,
  singular: singularProp,
  columns,
  fields,
  defaults,
  reorderable,
  transformSave,
  transformLoad,
}: ResourceManagerProps) {
  const { toast } = useToast();
  const singular =
    singularProp ??
    (title.replace(/^مدیریت\s+/, "").replace(/(های|ها)$/, "").trim() || title);

  /* ----------------------------- list state ------------------------------ */
  const [items, setItems] = useState<Record<string, any>[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
        if (debouncedSearch) params.set("q", debouncedSearch);
        const res = await fetch(`/api/admin/${resource}?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = await res.json().catch(() => null);
        if (cancelled) return;

        if (!res.ok || !json || !Array.isArray(json.items)) {
          setLoadError(json?.error ?? "دریافت اطلاعات ناموفق بود؛ لطفاً دوباره تلاش کنید");
          setItems([]);
          setTotal(0);
          setTotalPages(1);
          return;
        }

        const nextTotal = Number(json.total ?? json.items.length);
        const nextTotalPages = Math.max(1, Number(json.totalPages ?? 1));
        setItems(json.items);
        setTotal(nextTotal);
        setTotalPages(nextTotalPages);

        // Clamp the page when items shrink (e.g. after deletion or search).
        if (json.items.length === 0 && page > 1 && nextTotal > 0) {
          setPage(Math.max(1, Math.ceil(nextTotal / PAGE_SIZE)));
        }
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
        if (!cancelled) {
          setLoadError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [resource, page, debouncedSearch, reloadToken]);

  /* ----------------------------- form state ------------------------------ */
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  /* --------------------------- dynamic options ---------------------------- */
  const dynResources = useMemo(
    () => [...new Set(fields.filter((f) => f.dynamicOptions).map((f) => f.dynamicOptions as string))],
    [fields]
  );
  const [dynOptions, setDynOptions] = useState<Record<string, Option[]>>({});
  const [dynLoading, setDynLoading] = useState<string[]>([]);

  async function ensureDynOptions() {
    if (dynResources.length === 0) return;
    setDynLoading(dynResources);
    await Promise.all(
      dynResources.map(async (res) => {
        try {
          const response = await fetch(`/api/admin/${res}?all=1`);
          const json = await response.json().catch(() => null);
          if (response.ok && Array.isArray(json?.items)) {
            if (res === "categories") {
              // Tree-aware labels: groups first, children shown as "parent / child".
              const rawItems = json.items as {
                id: unknown;
                title?: unknown;
                parentId?: unknown;
              }[];
              const titleById = new Map<string, string>();
              for (const it of rawItems) {
                titleById.set(String(it.id), String(it.title ?? it.id));
              }
              const options = rawItems
                .map((it) => {
                  const parentTitle = it.parentId ? titleById.get(String(it.parentId)) : null;
                  return {
                    value: String(it.id),
                    label: parentTitle
                      ? `${parentTitle} / ${String(it.title ?? it.id)}`
                      : String(it.title ?? it.id),
                    isChild: Boolean(it.parentId),
                  };
                })
                .sort((a, b) => Number(a.isChild) - Number(b.isChild));
              setDynOptions((prev) => ({ ...prev, [res]: options }));
            } else {
              setDynOptions((prev) => ({
                ...prev,
                [res]: json.items.map((it: any) => ({
                  value: String(it.id),
                  label: String(it.title ?? it.id),
                })),
              }));
            }
          }
        } catch {
          // keep previous options on failure
        }
      })
    );
    setDynLoading([]);
  }

  /* ----------------------------- delete state ----------------------------- */
  const [deleteTarget, setDeleteTarget] = useState<Record<string, any> | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* ------------------------------- builders ------------------------------- */
  function buildForm(item: Record<string, any> | null): Record<string, any> {
    const base: Record<string, any> = {};
    if (!item) {
      for (const f of fields) {
        const provided = defaults[f.name];
        base[f.name] = provided !== undefined ? clone(provided) : emptyFor(f.type);
      }
      return base;
    }
    const data = transformLoad ? transformLoad(item) : { ...item };
    for (const f of fields) {
      const v = data[f.name];
      if (v === undefined) {
        base[f.name] = emptyFor(f.type);
      } else if (v !== null && typeof v === "object") {
        base[f.name] = clone(v);
      } else {
        base[f.name] = v;
      }
    }
    // Keep transform-only markers (e.g. gallery flags) out of render fields.
    for (const [key, v] of Object.entries(data)) {
      if (!(key in base)) base[key] = v !== null && typeof v === "object" ? clone(v) : v;
    }
    return base;
  }

  function setField(name: string, value: unknown) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setFormError(null);
  }

  function openCreate() {
    setEditingId(null);
    setFormError(null);
    setFieldErrors({});
    setForm(buildForm(null));
    setDialogOpen(true);
    void ensureDynOptions();
  }

  async function openEdit(item: Record<string, any>) {
    setEditingId(String(item.id));
    setFormError(null);
    setFieldErrors({});
    setDialogOpen(true);
    setFormLoading(true);
    void ensureDynOptions();

    let loaded: Record<string, any> = item;
    try {
      const res = await fetch(`/api/admin/${resource}/${item.id}`);
      const json = await res.json().catch(() => null);
      if (res.ok && json && typeof json === "object") loaded = json;
    } catch {
      // fall back to the list row data
    }
    setForm(buildForm(loaded));
    setFormLoading(false);
  }

  /* --------------------------------- save --------------------------------- */
  function validateRequired(): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const f of fields) {
      if (!f.required || f.type === "switch" || f.type === "number" || f.type === "specs" || f.type === "features") {
        continue;
      }
      const v = form[f.name];
      if (f.type === "images") {
        if (!Array.isArray(v) || v.length === 0) errors[f.name] = `${f.label} الزامی است`;
        continue;
      }
      if (v === undefined || v === null || String(v).trim() === "") {
        errors[f.name] =
          f.type === "select" ||
          f.type === "image" ||
          f.type === "video" ||
          f.type === "media" ||
          f.type === "product-image"
            ? `انتخاب ${f.label} الزامی است`
            : `${f.label} الزامی است`;
      }
    }
    return errors;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateRequired();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("لطفاً اطلاعات الزامی را تکمیل کنید");
      return;
    }
    setFieldErrors({});

    let payload: Record<string, any>;
    try {
      payload = transformSave ? transformSave({ ...form }) : { ...form };
    } catch {
      setFormError("خطا در پردازش اطلاعات فرم؛ لطفاً مقادیر وارد‌شده را بررسی کنید");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(editingId ? `/api/admin/${resource}/${editingId}` : `/api/admin/${resource}`, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };

      if (!res.ok) {
        if (data.fields) setFieldErrors(data.fields);
        setFormError(data.error ?? "ذخیره‌سازی ناموفق بود؛ لطفاً دوباره تلاش کنید");
        toast({
          title: "ذخیره‌سازی ناموفق بود",
          description: data.error ?? "لطفاً اطلاعات فرم را بررسی کنید",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: editingId ? `${singular} با موفقیت ویرایش شد` : `${singular} با موفقیت ثبت شد`,
      });
      setDialogOpen(false);
      setReloadToken((t) => t + 1);
    } catch {
      setFormError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
    } finally {
      setSaving(false);
    }
  }

  /* -------------------------------- delete -------------------------------- */
  const deleteTargetTitle = String(resolvePath(deleteTarget, "title") ?? "");

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/${resource}/${deleteTarget.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        toast({
          title: "حذف ناموفق بود",
          description: data.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }

      toast({ title: `${singular} با موفقیت حذف شد` });
      const wasLastOnPage = items.length <= 1;
      setDeleteTarget(null);
      if (wasLastOnPage && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        setReloadToken((t) => t + 1);
      }
    } catch {
      toast({
        title: "حذف ناموفق بود",
        description: "ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  }

  /* ------------------------------- reorder -------------------------------- */
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  /** Swaps «ترتیب نمایش» with the adjacent row (same page) and reloads the list. */
  async function handleReorder(item: Record<string, any>, direction: "up" | "down") {
    const index = items.findIndex((entry) => entry.id === item.id);
    const neighbor = items[index + (direction === "up" ? -1 : 1)];
    if (!neighbor) return;

    const currentOrder = Number(item.sortOrder ?? 0);
    const neighborOrder = Number(neighbor.sortOrder ?? 0);
    if (currentOrder === neighborOrder) {
      toast({
        title: "تغییر ترتیب ممکن نیست",
        description: "این دو مورد ترتیب نمایش یکسانی دارند؛ مقدار «ترتیب نمایش» را در فرم ویرایش تغییر دهید.",
      });
      return;
    }

    setReorderingId(String(item.id));
    try {
      const headers = { "Content-Type": "application/json" };
      const [responseA, responseB] = await Promise.all([
        fetch(`/api/admin/${resource}/${item.id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ sortOrder: neighborOrder }),
        }),
        fetch(`/api/admin/${resource}/${neighbor.id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ sortOrder: currentOrder }),
        }),
      ]);
      if (!responseA.ok || !responseB.ok) {
        const data = await responseA.json().catch(() => null);
        toast({
          title: "تغییر ترتیب ناموفق بود",
          description: (data as { error?: string } | null)?.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "ترتیب نمایش به‌روزرسانی شد" });
      setReloadToken((token) => token + 1);
    } catch {
      toast({
        title: "تغییر ترتیب ناموفق بود",
        description: "ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید",
        variant: "destructive",
      });
    } finally {
      setReorderingId(null);
    }
  }

  /* ------------------------------ table cells ----------------------------- */
  function renderCell(column: ColumnDef, item: Record<string, any>) {
    const raw = resolvePath(item, column.name);
    const itemTitle = String(resolvePath(item, "title") ?? "مورد");

    switch (column.type ?? "text") {
      case "icon": {
        if (!raw) return <span className="text-muted-foreground">—</span>;
        const CellIcon = getCategoryIcon(typeof raw === "string" ? raw : null);
        return (
          <span
            className="grid size-10 place-items-center rounded-md border border-border bg-brand-blue-soft text-brand-blue"
            aria-label={`آیکون ${itemTitle}`}
          >
            <CellIcon className="size-5" aria-hidden />
          </span>
        );
      }
      case "image":
        return raw ? (
          <span className="relative block size-10 overflow-hidden rounded-md border border-border bg-muted">
            <Image
              src={String(raw)}
              alt={`تصویر ${itemTitle}`}
              fill
              sizes="40px"
              className="object-cover"
             unoptimized />
          </span>
        ) : (
          <span
            className="grid size-10 place-items-center rounded-md border border-border bg-muted text-muted-foreground"
            aria-label="بدون تصویر"
          >
            <ImageIcon className="size-4" aria-hidden />
          </span>
        );
      case "product-image":
        // Product photos always render on the white product canvas with the BLUE HOME
        // logo below — the same treatment the storefront applies.
        return (
          <span className="relative block size-10 overflow-hidden rounded-md border border-border bg-white">
            <ProductImage
              src={typeof raw === "string" && raw ? raw : null}
              alt={`تصویر ${itemTitle}`}
              sizes="40px"
              compact
              fillContainer
            />
          </span>
        );
      case "switch": {
        const active = Boolean(raw);
        return (
          <Badge
            className={cn(
              "border-transparent",
              active ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"
            )}
          >
            {active ? "فعال" : "غیرفعال"}
          </Badge>
        );
      }
      case "badge":
        return raw ? (
          <Badge className="border-transparent bg-accent text-accent-foreground">{column.label}</Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      case "number":
        return (
          <span dir="ltr" className="tabular-nums">
            {raw === undefined || raw === null || raw === "" ? "—" : faNum(String(raw))}
          </span>
        );
      default:
        return raw === undefined || raw === null || String(raw).trim() === "" ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <span className="line-clamp-1 max-w-[260px]">{String(raw)}</span>
        );
    }
  }

  /* --------------------------------- render -------------------------------- */
  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-helper max-w-2xl">{subtitle}</p>}
        </div>
        <Button onClick={openCreate} className="shrink-0 self-start sm:self-auto">
          <Plus className="size-4" aria-hidden />
          افزودن {singular}
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search
          className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجو..."
          aria-label={`جستجو در ${title}`}
          className="ps-9"
        />
      </div>

      {/* Load error */}
      {loadError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>خطا در دریافت اطلاعات</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadToken((t) => t + 1)}
              disabled={loading}
            >
              <RefreshCcw className="size-3.5" aria-hidden />
              تلاش مجدد
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Table (sm and up) */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card sm:block">
        <Table className="min-w-[560px]">
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columns.map((column) => (
                <TableHead key={column.name} className="text-right first:ps-4">
                  {column.label}
                </TableHead>
              ))}
              <TableHead className="text-center">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, rowIndex) => (
                <TableRow key={`skeleton-${rowIndex}`}>
                  {columns.map((column) => (
                    <TableCell key={column.name} className="ps-4">
                      <Skeleton className={cn("h-5", column.type === "image" ? "size-10 rounded-md" : "w-28")} />
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex justify-center gap-1">
                      <Skeleton className="size-8 rounded-md" />
                      <Skeleton className="size-8 rounded-md" />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="py-14">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <PackageOpen className="size-8" aria-hidden />
                    <p className="text-sm font-medium">موردی ثبت نشده است</p>
                    <p className="text-caption">
                      برای افزودن {singular} از دکمه «افزودن {singular}» استفاده کنید.
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, itemIndex) => (
                <TableRow key={String(item.id)}>
                  {columns.map((column) => (
                    <TableCell key={column.name} className="ps-4">
                      {renderCell(column, item)}
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      {reorderable && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-foreground"
                            disabled={reorderingId !== null || itemIndex === 0}
                            onClick={() => void handleReorder(item, "up")}
                            aria-label={`انتقال ${String(resolvePath(item, "title") ?? singular)} به بالا`}
                          >
                            <ChevronUp className="size-4" aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-foreground"
                            disabled={reorderingId !== null || itemIndex === items.length - 1}
                            onClick={() => void handleReorder(item, "down")}
                            aria-label={`انتقال ${String(resolvePath(item, "title") ?? singular)} به پایین`}
                          >
                            <ChevronDown className="size-4" aria-hidden />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void openEdit(item)}
                        aria-label={`ویرایش ${String(resolvePath(item, "title") ?? singular)}`}
                      >
                        <Pencil className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-brand-red-soft hover:text-destructive"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`حذف ${String(resolvePath(item, "title") ?? singular)}`}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Stacked card list (phones) */}
      <div className="space-y-3 sm:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, rowIndex) => (
            <div
              key={`mobile-skeleton-${rowIndex}`}
              className="space-y-3 rounded-xl border border-border bg-card p-3"
              aria-hidden
            >
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="size-10 rounded-md" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-card px-4 py-10 text-center text-muted-foreground">
            <PackageOpen className="size-8" aria-hidden />
            <p className="text-sm font-medium">موردی ثبت نشده است</p>
            <p className="text-caption">
              برای افزودن {singular} از دکمه «افزودن {singular}» استفاده کنید.
            </p>
          </div>
        ) : (
          items.map((item, itemIndex) => (
            <div key={`mobile-${String(item.id)}`} className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">{renderCell(columns[0], item)}</div>
                <div className="flex shrink-0 items-center gap-0.5">
                  {reorderable && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-10 text-muted-foreground hover:text-foreground"
                        disabled={reorderingId !== null || itemIndex === 0}
                        onClick={() => void handleReorder(item, "up")}
                        aria-label={`انتقال ${String(resolvePath(item, "title") ?? singular)} به بالا`}
                      >
                        <ChevronUp className="size-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-10 text-muted-foreground hover:text-foreground"
                        disabled={reorderingId !== null || itemIndex === items.length - 1}
                        onClick={() => void handleReorder(item, "down")}
                        aria-label={`انتقال ${String(resolvePath(item, "title") ?? singular)} به پایین`}
                      >
                        <ChevronDown className="size-4" aria-hidden />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10"
                    onClick={() => void openEdit(item)}
                    aria-label={`ویرایش ${String(resolvePath(item, "title") ?? singular)}`}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-10 text-destructive hover:bg-brand-red-soft hover:text-destructive"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`حذف ${String(resolvePath(item, "title") ?? singular)}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              </div>
              {columns.length > 1 && (
                <dl className="mt-2 space-y-2 border-t border-border pt-2">
                  {columns.slice(1).map((column) => (
                    <div key={`mobile-${String(item.id)}-${column.name}`} className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 pt-0.5 text-xs text-muted-foreground">{column.label}</dt>
                      <dd className="min-w-0 flex-1 text-start">{renderCell(column, item)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-helper">مجموع: {faNum(total)} مورد</p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            aria-label="صفحه قبل"
          >
            <ChevronRight className="size-4" aria-hidden />
            قبلی
          </Button>
          <span className="min-w-28 text-center text-sm text-muted-foreground">
            صفحه {faNum(page)} از {faNum(totalPages)}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            aria-label="صفحه بعد"
          >
            بعدی
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Create / edit dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !saving) setDialogOpen(false);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto blue-home-scrollbar sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `ویرایش ${singular}` : `افزودن ${singular}`}</DialogTitle>
            <DialogDescription>
              {editingId
                ? "تغییرات مورد نظر را اعمال کنید و سپس ذخیره کنید."
                : `اطلاعات ${singular} جدید را وارد کنید.`}
            </DialogDescription>
          </DialogHeader>

          {formLoading ? (
            <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
              {fields.slice(0, 6).map((f) => (
                <div key={f.name} className={cn("space-y-2", FULL_SPAN_TYPES.has(f.type) && "sm:col-span-2")}>
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSave} noValidate className="space-y-4">
              {formError && (
                <Alert variant="destructive">
                  <TriangleAlert aria-hidden />
                  <AlertDescription>{formError}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                {fields.map((field) => {
                  const dynamicOptions = field.dynamicOptions
                    ? (dynOptions[field.dynamicOptions] ?? []).filter(
                        (option) =>
                          !(field.excludeSelf && editingId && option.value === editingId)
                      )
                    : undefined;
                  return (
                    <FieldRenderer
                      key={field.name}
                      field={field}
                      value={form[field.name]}
                      error={fieldErrors[field.name]}
                      disabled={saving}
                      options={dynamicOptions}
                      optionsLoading={
                        field.dynamicOptions
                          ? dynLoading.includes(field.dynamicOptions)
                          : false
                      }
                      form={form}
                      onPatch={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                      onChange={(value) => setField(field.name, value)}
                    />
                  );
                })}
              </div>

              <DialogFooter className="gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                  انصراف
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  {saving ? "در حال ذخیره..." : "ذخیره"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف {singular}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTargetTitle ? (
                <>
                  «{deleteTargetTitle}» حذف خواهد شد؛ این عمل بازگشت‌پذیر نیست.
                </>
              ) : (
                "این عمل بازگشت‌پذیر نیست."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {deleting && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {deleting ? "در حال حذف..." : "حذف"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
