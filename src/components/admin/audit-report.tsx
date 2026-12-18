"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  RefreshCcw,
  Search,
  ShieldCheck,
  XCircle,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toFaDigits } from "@/lib/format";

type RoleState = "ADMIN" | "CUSTOMER" | "GUEST";
type ResultState = "SUCCESS" | "FAILURE";
type CategoryState = "all" | "auth" | "commerce" | "support" | "account" | "content" | "admin";

interface AuditItem {
  id: string;
  action: string;
  actionLabel: string;
  entityLabel: string;
  actorName: string;
  actorRole: RoleState;
  result: ResultState;
  summary: string;
  createdAt: string;
}
interface AuditResponse {
  items: AuditItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  stats: { total: number; success: number; failed: number; today: number };
}
interface Filters {
  search: string;
  category: CategoryState;
  role: "all" | RoleState;
  result: "all" | ResultState;
  from: string;
  to: string;
}

const ROLE_LABELS: Record<RoleState, string> = {
  ADMIN: "مدیر",
  CUSTOMER: "مشتری",
  GUEST: "مهمان",
};

function formatAuditDate(value: string) {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
function xmlEscape(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}
function reportFilename(extension: string) {
  return "blue-home-operations-" + new Date().toISOString().slice(0, 10) + "." + extension;
}
function bytesFromString(value: string) {
  return new TextEncoder().encode(value);
}
function concatBytes(chunks: Uint8Array[]) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((chunk) => {
    out.set(chunk, offset);
    offset += chunk.length;
  });
  return out;
}
function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files: { name: string; data: string }[]) {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  files.forEach((file) => {
    const name = bytesFromString(file.name);
    const data = bytesFromString(file.data);
    const checksum = crc32(data);
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x21, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    localParts.push(local);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x21, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centralParts.push(central);
    offset += local.length;
  });

  const directory = concatBytes(centralParts);
  const end = new Uint8Array(22);
  const dv = new DataView(end.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(4, 0, true);
  dv.setUint16(6, 0, true);
  dv.setUint16(8, files.length, true);
  dv.setUint16(10, files.length, true);
  dv.setUint32(12, directory.length, true);
  dv.setUint32(16, offset, true);
  dv.setUint16(20, 0, true);
  return new Blob([...localParts, directory, end], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
function excelColumn(index: number) {
  let number = index + 1;
  let result = "";
  while (number > 0) {
    const remainder = (number - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    number = Math.floor((number - 1) / 26);
  }
  return result;
}
function createXlsx(rows: AuditItem[]) {
  const headings = ["ردیف", "کاربر", "نقش", "عملیات", "بخش", "شرح رویداد", "وضعیت", "تاریخ و ساعت"];
  const values = rows.map((row, index) => [
    index + 1,
    row.actorName,
    ROLE_LABELS[row.actorRole],
    row.actionLabel,
    row.entityLabel,
    row.summary,
    row.result === "SUCCESS" ? "موفق" : "ناموفق",
    formatAuditDate(row.createdAt),
  ]);
  const allRows: (string | number)[][] = [headings, ...values];
  const xmlRows = allRows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      const ref = excelColumn(colIndex) + (rowIndex + 1);
      const style = rowIndex === 0 ? 1 :
        (colIndex === 6 ? (value === "موفق" ? 2 : 3) : 0);
      if (typeof value === "number") {
        return '<c r="' + ref + '" s="' + style + '" t="n"><v>' + value + '</v></c>';
      }
      return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' +
        xmlEscape(value) + '</t></is></c>';
    }).join("");
    return '<row r="' + (rowIndex + 1) + '" ht="' + (rowIndex === 0 ? 30 : 26) +
      '" customHeight="1">' + cells + "</row>";
  }).join("");

  const worksheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<dimension ref="A1:H' + allRows.length + '"/>' +
    '<sheetViews><sheetView workbookViewId="0" rightToLeft="1" showGridLines="0"/></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="24"/>' +
    '<cols><col min="1" max="1" width="9" customWidth="1"/><col min="2" max="3" width="20" customWidth="1"/>' +
    '<col min="4" max="5" width="24" customWidth="1"/><col min="6" max="6" width="48" customWidth="1"/>' +
    '<col min="7" max="7" width="14" customWidth="1"/><col min="8" max="8" width="28" customWidth="1"/></cols>' +
    '<sheetData>' + xmlRows + '</sheetData><autoFilter ref="A1:H' + allRows.length + '"/>' +
    '<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>';

  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><color rgb="FF172B4D"/><name val="IRANYekanX"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="IRANYekanX"/><family val="2"/></font></fonts>' +
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF174A82"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE3F7EC"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFCE8E8"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FFD7E1EC"/></left><right style="thin"><color rgb="FFD7E1EC"/></right>' +
    '<top style="thin"><color rgb="FFD7E1EC"/></top><bottom style="thin"><color rgb="FFD7E1EC"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0"><alignment horizontal="right" vertical="center"/></xf></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  return makeZip([
    { name: "[Content_Types].xml", data:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { name: "_rels/.rels", data:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: "xl/workbook.xml", data:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<bookViews><workbookView/></bookViews><sheets><sheet name="گزارش عملیات" sheetId="1" r:id="rId1"/></sheets></workbook>' },
    { name: "xl/_rels/workbook.xml.rels", data:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: "xl/worksheets/sheet1.xml", data: worksheet },
    { name: "xl/styles.xml", data: styles },
  ]);
}

function clipText(ctx: CanvasRenderingContext2D, value: string, width: number) {
  let text = value || "—";
  if (ctx.measureText(text).width <= width) return text;
  while (text.length > 1 && ctx.measureText(text + "…").width > width) {
    text = text.slice(0, -1);
  }
  return text + "…";
}
function drawReportPage(rows: AuditItem[], page: number, pages: number, total: number, tall = false) {
  const width = 1800;
  const height = tall ? 360 + Math.max(rows.length, 1) * 55 + 90 : 1273;
  const margin = 58;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("امکان ساخت تصویر گزارش وجود ندارد");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.direction = "rtl";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#174a82";
  ctx.fillRect(0, 0, width, 14);
  ctx.fillStyle = "#172b4d";
  ctx.textAlign = "right";
  ctx.font = "bold 34px IRANYekanX, Tahoma, sans-serif";
  ctx.fillText("گزارش عملیات سامانه بلو هوم", width - margin, 74);
  ctx.fillStyle = "#64748b";
  ctx.font = "19px IRANYekanX, Tahoma, sans-serif";
  ctx.fillText("سیاهه فعالیت کاربران، مدیران و رویدادهای فروشگاه", width - margin, 117);
  ctx.textAlign = "left";
  ctx.fillText("زمان تهیه: " + formatAuditDate(new Date().toISOString()), margin, 164);

  const stats = [
    { label: "کل رویدادهای فیلترشده", value: toFaDigits(total), color: "#174a82" },
    { label: "موفق", value: toFaDigits(rows.filter((item) => item.result === "SUCCESS").length), color: "#13845b" },
    { label: "ناموفق", value: toFaDigits(rows.filter((item) => item.result === "FAILURE").length), color: "#c53030" },
  ];
  stats.forEach((stat, index) => {
    const x = width - margin - (index + 1) * 312;
    ctx.fillStyle = "#f3f7fc";
    ctx.fillRect(x, 198, 294, 58);
    ctx.strokeStyle = "#dbe6f2";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 198, 294, 58);
    ctx.textAlign = "right";
    ctx.fillStyle = stat.color;
    ctx.font = "bold 20px IRANYekanX, Tahoma, sans-serif";
    ctx.fillText(stat.value, x + 278, 226);
    ctx.fillStyle = "#53657d";
    ctx.font = "16px IRANYekanX, Tahoma, sans-serif";
    ctx.fillText(stat.label, x + 205, 226);
  });

  const columns = [
    { title: "ردیف", width: 70 },
    { title: "کاربر / نقش", width: 215 },
    { title: "عملیات", width: 220 },
    { title: "بخش", width: 175 },
    { title: "وضعیت", width: 120 },
    { title: "شرح رویداد", width: 570 },
    { title: "تاریخ و ساعت", width: 314 },
  ];
  const headY = 282;
  const headH = 58;
  const rowH = 55;
  ctx.fillStyle = "#eaf2fb";
  ctx.fillRect(margin, headY, width - margin * 2, headH);
  ctx.strokeStyle = "#b8cce1";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, headY, width - margin * 2, headH);
  let right = width - margin;
  ctx.font = "bold 17px IRANYekanX, Tahoma, sans-serif";
  ctx.fillStyle = "#173b64";
  ctx.textAlign = "right";
  columns.forEach((column) => {
    const left = right - column.width;
    ctx.strokeRect(left, headY, column.width, headH);
    ctx.fillText(column.title, right - 11, headY + headH / 2);
    right = left;
  });

  let y = headY + headH;
  rows.forEach((item, index) => {
    const values = [
      toFaDigits((page - 1) * 15 + index + 1),
      item.actorName + " · " + ROLE_LABELS[item.actorRole],
      item.actionLabel,
      item.entityLabel,
      item.result === "SUCCESS" ? "موفق" : "ناموفق",
      item.summary,
      formatAuditDate(item.createdAt),
    ];
    ctx.fillStyle = index % 2 === 0 ? "#fff" : "#f8fafc";
    ctx.fillRect(margin, y, width - margin * 2, rowH);
    let cellRight = width - margin;
    columns.forEach((column, colIndex) => {
      const left = cellRight - column.width;
      ctx.strokeStyle = "#d9e3ed";
      ctx.lineWidth = 1;
      ctx.strokeRect(left, y, column.width, rowH);
      if (colIndex === 4) {
        const failed = item.result === "FAILURE";
        ctx.fillStyle = failed ? "#fde8e8" : "#def7e9";
        ctx.fillRect(left + 15, y + 11, column.width - 30, rowH - 22);
        ctx.fillStyle = failed ? "#a52b2b" : "#116c4b";
      } else {
        ctx.fillStyle = "#24364b";
      }
      ctx.font = colIndex === 0 ? "bold 17px IRANYekanX, Tahoma, sans-serif" : "15px IRANYekanX, Tahoma, sans-serif";
      ctx.textAlign = colIndex === 0 ? "center" : "right";
      const text = clipText(ctx, values[colIndex], column.width - 20);
      ctx.fillText(text, colIndex === 0 ? left + column.width / 2 : cellRight - 10, y + rowH / 2);
      cellRight = left;
    });
    y += rowH;
  });

  if (rows.length === 0) {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(margin, y, width - margin * 2, rowH * 2);
    ctx.strokeStyle = "#d9e3ed";
    ctx.strokeRect(margin, y, width - margin * 2, rowH * 2);
    ctx.fillStyle = "#64748b";
    ctx.font = "20px IRANYekanX, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("برای فیلترهای انتخاب‌شده رویدادی ثبت نشده است", width / 2, y + rowH);
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "15px IRANYekanX, Tahoma, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("بلو هوم · گزارش مدیریتی · صفحه " + toFaDigits(page) + " از " + toFaDigits(pages), width - margin, height - 33);
  ctx.textAlign = "left";
  ctx.fillText("BLUE HOME", margin, height - 33);
  return canvas;
}
function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("ساخت فایل خروجی ناموفق بود"));
    }, type, quality);
  });
}
async function createPdf(jpegImages: Uint8Array[]) {
  const encoder = new TextEncoder();
  const objects: Uint8Array[] = [new Uint8Array(0)];
  const pageIds: number[] = [];
  objects[1] = encoder.encode("<< /Type /Catalog /Pages 2 0 R >>");
  pages.forEach((_, index) => {
    pageIds.push(3 + index * 3);
  });
  objects[2] = encoder.encode("<< /Type /Pages /Kids [" + pageIds.map((id) => id + " 0 R").join(" ") + "] /Count " + pageIds.length + " >>");
  jpegImages.forEach((jpeg, index) => {
    const pageId = 3 + index * 3;
    const imageId = pageId + 1;
    const contentId = pageId + 2;
    objects[pageId] = encoder.encode(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 " +
      imageId + " 0 R >> >> /Contents " + contentId + " 0 R >>"
    );
    const imageStart = encoder.encode(
      "<< /Type /XObject /Subtype /Image /Width 1800 /Height 1273 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpeg.length + " >>\nstream\n"
    );
    objects[imageId] = concatBytes([imageStart, jpeg, encoder.encode("\nendstream")]);
    const stream = encoder.encode("q\n842 0 0 595 0 0 cm\n/Im0 Do\nQ");
    objects[contentId] = concatBytes([
      encoder.encode("<< /Length " + stream.length + " >>\nstream\n"),
      stream,
      encoder.encode("\nendstream"),
    ]);
  });

  const parts: Uint8Array[] = [encoder.encode("%PDF-1.4\n%BLUEHOME\n")];
  const offsets: number[] = [0];
  let length = parts[0].length;
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = length;
    const part = concatBytes([
      encoder.encode(id + " 0 obj\n"),
      objects[id],
      encoder.encode("\nendobj\n"),
    ]);
    parts.push(part);
    length += part.length;
  }
  const xrefOffset = length;
  let xref = "xref\n0 " + objects.length + "\n0000000000 65535 f \n";
  for (let id = 1; id < objects.length; id += 1) {
    xref += String(offsets[id]).padStart(10, "0") + " 00000 n \n";
  }
  xref += "trailer\n<< /Size " + objects.length + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  parts.push(encoder.encode(xref));
  return new Blob([concatBytes(parts)], { type: "application/pdf" });
}

export function AuditReport() {
  const [draft, setDraft] = useState<Filters>({
    search: "", category: "all", role: "all", result: "all", from: "", to: "",
  });
  const [filters, setFilters] = useState(draft);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
    if (filters.search.trim()) params.set("search", filters.search.trim());
    if (filters.category !== "all") params.set("category", filters.category);
    if (filters.role !== "all") params.set("role", filters.role);
    if (filters.result !== "all") params.set("result", filters.result);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    return params.toString();
  }, [filters, page, pageSize]);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/audit-logs?" + query, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error ?? "دریافت گزارش عملیات ناموفق بود");
      setData(payload as AuditResponse);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "خطا در دریافت گزارش");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportRows = useCallback(async () => {
    const params = new URLSearchParams({ page: "1", limit: "5000", export: "1" });
    if (filters.search.trim()) params.set("search", filters.search.trim());
    if (filters.category !== "all") params.set("category", filters.category);
    if (filters.role !== "all") params.set("role", filters.role);
    if (filters.result !== "all") params.set("result", filters.result);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
    const response = await fetch("/api/admin/audit-logs?" + params, { cache: "no-store" });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.error ?? "دریافت اطلاعات خروجی ناموفق بود");
    return payload as AuditResponse;
  }, [filters]);

  const applyFilters = () => {
    setPage(1);
    setFilters({ ...draft });
  };
  const clearFilters = () => {
    const empty: Filters = { search: "", category: "all", role: "all", result: "all", from: "", to: "" };
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const exportExcel = async () => {
    setExporting("excel");
    setMessage("");
    try {
      const result = await exportRows();
      downloadBlob(createXlsx(result.items), reportFilename("xlsx"));
      setMessage("فایل Excel شامل " + toFaDigits(result.items.length) + " رویداد آماده شد." +
        (result.pagination.total > result.items.length ? " سقف خروجی ۵۰۰۰ رویداد است." : ""));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ساخت Excel ناموفق بود");
    } finally {
      setExporting(null);
    }
  };
  const exportPdf = async () => {
    setExporting("pdf");
    setMessage("");
    try {
      await document.fonts.ready;
      await document.fonts.load('20px "IRANYekanX"');
      const result = await exportRows();
      const pageCount = Math.max(1, Math.ceil(result.items.length / 15));
      const jpegPages: Uint8Array[] = [];
      for (let index = 0; index < pageCount; index += 1) {
        const canvas = drawReportPage(result.items.slice(index * 15, (index + 1) * 15), index + 1, pageCount, result.pagination.total);
        const pageBlob = await canvasBlob(canvas, "image/jpeg", 0.94);
        jpegPages.push(new Uint8Array(await pageBlob.arrayBuffer()));
        canvas.width = 0;
        canvas.height = 0;
      }
      downloadBlob(await createPdf(jpegPages), reportFilename("pdf"));
      setMessage("فایل PDF چندصفحه‌ای با " + toFaDigits(result.items.length) + " رویداد آماده شد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ساخت PDF ناموفق بود");
    } finally {
      setExporting(null);
    }
  };
  const exportPng = async () => {
    setExporting("png");
    setMessage("");
    try {
      await document.fonts.ready;
      await document.fonts.load('20px "IRANYekanX"');
      const result = await exportRows();
      const firstRows = result.items.slice(0, 40);
      const canvas = drawReportPage(firstRows, 1, 1, result.pagination.total, true);
      downloadBlob(await canvasBlob(canvas, "image/png"), reportFilename("png"));
      setMessage("تصویر با وضوح بالا آماده شد." +
        (result.items.length > firstRows.length ? " تصویر شامل ۴۰ رویداد اول است؛ برای همه موارد PDF یا Excel بگیرید." : ""));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "ساخت تصویر ناموفق بود");
    } finally {
      setExporting(null);
    }
  };

  const clearAllLogs = async () => {
    if (clearing) return;
    setClearing(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/audit-logs", {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "پاکسازی گزارش‌ها انجام نشد");
      }

      const deletedCount =
        typeof payload?.deletedCount === "number" ? payload.deletedCount : 0;
      const emptyFilters: Filters = {
        search: "",
        category: "all",
        role: "all",
        result: "all",
        from: "",
        to: "",
      };
      setDraft(emptyFilters);
      setFilters(emptyFilters);
      setPage(1);
      setData({
        items: [],
        pagination: { page: 1, limit: pageSize, total: 0, totalPages: 1 },
        stats: { total: 0, success: 0, failed: 0, today: 0 },
      });
      setClearDialogOpen(false);
      setMessage("پاکسازی کامل انجام شد؛ " + toFaDigits(deletedCount) + " رکورد گزارش حذف شد.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "پاکسازی گزارش‌ها ناموفق بود");
    } finally {
      setClearing(false);
    }
  };

  const stats = data?.stats ?? { total: 0, success: 0, failed: 0, today: 0 };
  const pageCount = data?.pagination.totalPages ?? 1;

  return (
    <Card className="overflow-hidden border-slate-200 shadow-sm">
      <CardHeader className="gap-4 border-b bg-gradient-to-l from-slate-50 to-white px-5 py-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#174a82] text-white shadow-sm">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <CardTitle className="text-lg font-extrabold text-slate-900">گزارش‌گیری حرفه‌ای</CardTitle>
              <p className="mt-1 text-xs leading-6 text-slate-500">
                ثبت و پیگیری ورود و خروج، خرید، تماس، سبد خرید، علاقه‌مندی‌ها و پیام‌های پشتیبانی
              </p>
            </div>
          </div>
          <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setClearDialogOpen(true)}
              disabled={clearing || !!exporting}
              className="shrink-0 bg-red-600 hover:bg-red-700"
            >
              <Trash2 className="size-4" />
              پاکسازی
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="shrink-0">
              <RefreshCcw className={"size-4 " + (loading ? "animate-spin" : "")} /> تازه‌سازی
            </Button>
            <Button type="button" size="sm" className="shrink-0 bg-[#17633f] hover:bg-[#125333]" onClick={() => void exportExcel()} disabled={!!exporting || !data?.pagination.total}>
              <FileSpreadsheet className="size-4" /> {exporting === "excel" ? "در حال ساخت..." : "خروجی Excel"}
            </Button>
            <Button type="button" size="sm" className="shrink-0 bg-[#174a82] hover:bg-[#123b69]" onClick={() => void exportPdf()} disabled={!!exporting || !data?.pagination.total}>
              <FileText className="size-4" /> {exporting === "pdf" ? "در حال ساخت..." : "خروجی PDF"}
            </Button>
            <Button type="button" size="sm" variant="outline" className="shrink-0 border-slate-300 text-slate-700" onClick={() => void exportPng()} disabled={!!exporting || !data?.pagination.total}>
              <FileImage className="size-4" /> {exporting === "png" ? "در حال ساخت..." : "خروجی تصویر"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-center justify-between text-xs text-slate-500">کل رویدادها <Activity className="size-4 text-[#174a82]" /></div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">{toFaDigits(stats.total)}</div>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-3">
            <div className="flex items-center justify-between text-xs text-emerald-800">عملیات موفق <CheckCircle2 className="size-4" /></div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-emerald-800">{toFaDigits(stats.success)}</div>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/60 px-4 py-3">
            <div className="flex items-center justify-between text-xs text-rose-800">عملیات ناموفق <XCircle className="size-4" /></div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-rose-800">{toFaDigits(stats.failed)}</div>
          </div>
          <div className="rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3">
            <div className="flex items-center justify-between text-xs text-sky-800">رویدادهای امروز <CalendarDays className="size-4" /></div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-sky-800">{toFaDigits(stats.today)}</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Search className="size-4 text-[#174a82]" /> جست‌وجو و فیلتر گزارش
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="space-y-1 xl:col-span-2">
              <label htmlFor="audit-search" className="text-xs font-medium text-slate-500">جست‌وجو</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input id="audit-search" value={draft.search}
                  onChange={(event) => setDraft((current) => ({ ...current, search: event.target.value }))}
                  onKeyDown={(event) => { if (event.key === "Enter") applyFilters(); }}
                  placeholder="نام کاربر، عملیات، بخش یا شرح..." className="bg-white pr-9" />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="audit-category" className="text-xs font-medium text-slate-500">نوع فعالیت</label>
              <select id="audit-category" value={draft.category}
                onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value as CategoryState }))}
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-[#174a82]">
                <option value="all">همه فعالیت‌ها</option><option value="auth">ورود و خروج</option>
                <option value="commerce">خرید و سبد خرید</option><option value="support">تماس و پشتیبانی</option>
                <option value="account">حساب‌های کاربری</option><option value="content">مدیریت محتوا</option>
                <option value="admin">سایر عملیات مدیر</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="audit-role" className="text-xs font-medium text-slate-500">نقش</label>
              <select id="audit-role" value={draft.role}
                onChange={(event) => setDraft((current) => ({ ...current, role: event.target.value as Filters["role"] }))}
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-[#174a82]">
                <option value="all">همه نقش‌ها</option><option value="ADMIN">مدیر</option>
                <option value="CUSTOMER">مشتری</option><option value="GUEST">مهمان</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="audit-result" className="text-xs font-medium text-slate-500">وضعیت</label>
              <select id="audit-result" value={draft.result}
                onChange={(event) => setDraft((current) => ({ ...current, result: event.target.value as Filters["result"] }))}
                className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm outline-none focus:border-[#174a82]">
                <option value="all">همه وضعیت‌ها</option><option value="SUCCESS">موفق</option><option value="FAILURE">ناموفق</option>
              </select>
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="space-y-1">
              <label htmlFor="audit-from" className="text-xs font-medium text-slate-500">از تاریخ</label>
              <Input id="audit-from" type="date" dir="ltr" value={draft.from}
                onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))} className="bg-white" />
            </div>
            <div className="space-y-1">
              <label htmlFor="audit-to" className="text-xs font-medium text-slate-500">تا تاریخ</label>
              <Input id="audit-to" type="date" dir="ltr" value={draft.to}
                onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))} className="bg-white" />
            </div>
            <div className="flex items-end gap-2 xl:col-span-4">
              <Button type="button" onClick={applyFilters} className="bg-[#174a82] hover:bg-[#123b69]">
                <Search className="size-4" /> اعمال فیلترها
              </Button>
              <Button type="button" variant="outline" onClick={clearFilters}>پاک‌کردن فیلترها</Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-[#174a82]" /> گزارش بر پایه رویدادهای ثبت‌شده در سرور فروشگاه است.</div>
          <label className="flex items-center gap-2">تعداد در صفحه
            <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs">
              <option value={20}>۲۰</option><option value={50}>۵۰</option><option value={100}>۱۰۰</option>
            </select>
          </label>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-right text-sm">
              <thead><tr className="bg-[#edf4fb] text-slate-800">
                <th className="border-b border-slate-200 px-3 py-3 font-bold">کاربر</th>
                <th className="border-b border-slate-200 px-3 py-3 font-bold">نقش</th>
                <th className="border-b border-slate-200 px-3 py-3 font-bold">عملیات</th>
                <th className="border-b border-slate-200 px-3 py-3 font-bold">بخش</th>
                <th className="border-b border-slate-200 px-3 py-3 font-bold">شرح رویداد</th>
                <th className="border-b border-slate-200 px-3 py-3 font-bold">تاریخ و ساعت</th>
                <th className="border-b border-slate-200 px-3 py-3 text-center font-bold">وضعیت</th>
              </tr></thead>
              <tbody>
                {loading ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    {Array.from({ length: 7 }).map((__, cell) => (
                      <td key={cell} className="border-b border-slate-100 px-3 py-4"><div className="h-4 rounded bg-slate-100" /></td>
                    ))}
                  </tr>
                )) : data?.items.length ? data.items.map((item, index) => (
                  <tr key={item.id} className={index % 2 ? "bg-slate-50/70" : "bg-white"}>
                    <td className="border-b border-slate-100 px-3 py-3 font-semibold text-slate-800">{item.actorName}</td>
                    <td className="border-b border-slate-100 px-3 py-3">
                      <Badge variant="secondary" className={item.actorRole === "ADMIN" ? "bg-sky-100 text-sky-800" :
                        item.actorRole === "CUSTOMER" ? "bg-slate-100 text-slate-700" : "bg-amber-100 text-amber-800"}>
                        {ROLE_LABELS[item.actorRole]}
                      </Badge>
                    </td>
                    <td className="border-b border-slate-100 px-3 py-3 font-medium text-slate-700">{item.actionLabel}</td>
                    <td className="border-b border-slate-100 px-3 py-3 text-slate-600">{item.entityLabel}</td>
                    <td className="max-w-[360px] border-b border-slate-100 px-3 py-3 text-slate-600">
                      <span className="line-clamp-2 leading-6">{item.summary || "—"}</span>
                    </td>
                    <td className="whitespace-nowrap border-b border-slate-100 px-3 py-3 text-xs tabular-nums text-slate-500">{formatAuditDate(item.createdAt)}</td>
                    <td className="border-b border-slate-100 px-3 py-3 text-center">
                      {item.result === "SUCCESS" ? (
                        <Badge className="border-0 bg-emerald-100 text-emerald-800 hover:bg-emerald-100"><CheckCircle2 className="ml-1 size-3" /> موفق</Badge>
                      ) : (
                        <Badge className="border-0 bg-rose-100 text-rose-800 hover:bg-rose-100"><XCircle className="ml-1 size-3" /> ناموفق</Badge>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    {message || "برای این فیلترها رویدادی پیدا نشد."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">نمایش {toFaDigits(data?.items.length ?? 0)} مورد از {toFaDigits(data?.pagination.total ?? 0)} رویداد</p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Button type="button" size="sm" variant="outline" disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}>قبلی</Button>
              <span className="min-w-24 text-center text-xs tabular-nums text-slate-600">صفحه {toFaDigits(page)} از {toFaDigits(pageCount)}</span>
              <Button type="button" size="sm" variant="outline" disabled={page >= pageCount || loading}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>بعدی</Button>
            </div>
          </div>
        </div>

        {message && <p role="status" className="rounded-lg border border-sky-100 bg-sky-50 px-3 py-2 text-xs leading-6 text-sky-900">{message}</p>}
        <p className="flex items-center gap-2 text-[11px] leading-6 text-slate-400">
          <Download className="size-3.5 shrink-0" />
          خروجی Excel و PDF حداکثر ۵۰۰۰ رویداد مطابق فیلترها را شامل می‌شود؛ خروجی تصویر تا ۴۰ ردیف نخست را نمایش می‌دهد.
        </p>
      </CardContent>

      <AlertDialog open={clearDialogOpen} onOpenChange={(open) => !clearing && setClearDialogOpen(open)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle className="text-right">پاکسازی کامل سیاهه عملیات؟</AlertDialogTitle>
            <AlertDialogDescription className="text-right leading-7">
              این کار تمام گزارش‌های ثبت‌شده در سامانه را حذف می‌کند؛ شامل ورود و خروج، درخواست‌های خرید و تماس،
              فعالیت سبد خرید، علاقه‌مندی‌ها، پیام‌های پشتیبانی و عملیات مدیر. این حذف دائمی است و قابل بازگردانی نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-start">
            <AlertDialogCancel disabled={clearing}>انصراف</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={() => void clearAllLogs()} disabled={clearing}>
              <Trash2 className="size-4" />
              {clearing ? "در حال پاکسازی..." : "بله، همه گزارش‌ها حذف شوند"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
