/**
 * BLUE HOME comparison engine — pure, client-safe helpers (no server imports).
 *
 * Business rules:
 * - The store sells through phone inquiry: no prices exist anywhere, so the
 *   engine never touches prices and never invents data. Only attributes that
 *   are actually present in both products' records are compared.
 * - Numeric parsing supports Persian digits (۰-۹), Arabic-Indic digits
 *   (٠-٩), Persian decimal/thousand separators and unit words
 *   (لیتر، کیلوگرم، اینچ، دور، وات، دسی‌بل، ...).
 * - Energy labels follow A+++ > A++ > A+ > A > B > C > D > E > F > G.
 */

export interface ComparisonProduct {
  slug: string;
  title: string;
  model: string | null;
  brandTitle: string | null;
  specs: { key: string; value: string }[];
  features: string[];
  availability: string;
  mainImage: string | null;
}

export type ComparisonWinner = "a" | "b" | "tie" | null;
export type ComparisonRowKind = "objective" | "preference" | "textual";

export interface ComparisonRow {
  key: string;
  valueA: string | null;
  valueB: string | null;
  kind: ComparisonRowKind;
  winner: ComparisonWinner;
  /** Persian one-liner verdict shown under the attribute label. */
  explanation: string;
  /** Optional Persian note: which side holds the bigger value (preference rows). */
  detail?: string;
  /** Optional Persian caveat about the metric semantics. */
  caveat?: string;
}

export interface ComparisonConclusion {
  winsA: number;
  winsB: number;
  ties: number;
  objectiveCount: number;
  preferenceCount: number;
  textualCount: number;
  advantagesA: string[];
  advantagesB: string[];
  winner: "a" | "b" | null;
  summary: string;
}

export const MISSING_VALUE_LABEL = "اطلاعات موجود نیست";
export const PREFERENCE_LABEL = "مقایسه بر اساس اولویت خریدار است";

/* ---------------------------------------------------------------------------
 * Text normalization & numeric parsing
 * ------------------------------------------------------------------------ */

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian/Arabic-Indic digits and decimal separators to Latin form. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/٫/g, ".");
}

/** Collapse ZWNJ + whitespace so Persian keys match reliably. */
export function normalizeKey(key: string): string {
  return key.replace(/\u200c/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Extract the first number embedded in a (possibly Persian) spec value.
 * Examples: "۶۱۷ لیتر" -> 617, "1400 دور در دقیقه" -> 1400, "A++" -> null.
 */
export function parseNumeric(value: string): number | null {
  const normalized = normalizeDigits(value)
    .replace(/[٬،]/g, " ")
    .replace(/(\d),(\d)/g, "$1$2");
  const match = normalized.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number.parseFloat(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

const ENERGY_CLASS_RANK: Record<string, number> = {
  "A+++": 9,
  "A++": 8,
  "A+": 7,
  A: 6,
  B: 5,
  C: 4,
  D: 3,
  E: 2,
  F: 1,
  G: 0,
};

/**
 * Rank an energy label (A+++ ... G) found inside a spec value.
 * Returns null when the value does not contain a recognizable label, so
 * callers can safely fall back to "not comparable" instead of guessing.
 */
export function energyClassRank(value: string): number | null {
  const text = normalizeDigits(value).toUpperCase();
  // Letter grade A..G with optional plus signs. Lookbehind/lookahead on
  // alphanumerics prevent false matches inside ordinary Latin words
  // (e.g. "AUTOMATIC" must not read as class C, "AB123" as class B).
  const match = text.match(/(?<![A-Z0-9])([A-G])(\+{1,3})?(?![A-Z0-9])/);
  if (!match) return null;
  const label = `${match[1]}${match[2] ?? ""}`;
  const rank = ENERGY_CLASS_RANK[label];
  return typeof rank === "number" ? rank : null;
}

/* ---------------------------------------------------------------------------
 * Category-aware spec rules
 * ------------------------------------------------------------------------ */

interface SpecRule {
  kind: ComparisonRowKind;
  direction: "higher" | "lower" | "none";
  metric: "numeric" | "energyClass";
  domain:
    | "energy"
    | "water"
    | "noise"
    | "spin"
    | "programs"
    | "ports"
    | "suction"
    | "cooling"
    | "capacity"
    | "screen"
    | "generic";
  caveat?: string;
}

const TEXTUAL_RULE: SpecRule = {
  kind: "textual",
  direction: "none",
  metric: "numeric",
  domain: "generic",
};

/**
 * Decide how an attribute should be compared based on its semantics.
 * Order matters: specific rules (energy class, cooling capacity) must be
 * tested before the generic substrings they contain (مصرف، ظرفیت).
 */
export function getSpecRule(rawKey: string): SpecRule {
  const key = normalizeKey(rawKey);
  const has = (...patterns: RegExp[]) => patterns.some((p) => p.test(key));

  // Energy label: "کلاس انرژی", "برچسب انرژی", "رتبه مصرف انرژی", ...
  if (
    has(
      /کلاس انرژی/,
      /برچسب انرژی/,
      /رده انرژی/,
      /رتبه انرژی/,
      /کلاس مصرف/,
      /رتبه مصرف/,
      /energy (class|rating|label)/
    )
  ) {
    return { kind: "objective", direction: "higher", metric: "energyClass", domain: "energy" };
  }

  // Noise level: lower is quieter.
  if (has(/صدا/, /نویز/, /دسی بل/, /دسیبل/, /decibel/, /\bdb\b/)) {
    return { kind: "objective", direction: "lower", metric: "numeric", domain: "noise" };
  }

  // Consumption (energy / water): lower is better. Energy-class keys are
  // already captured above, so "رتبه مصرف انرژی" never reaches here.
  if (has(/مصرف/, /consumption/)) {
    return {
      kind: "objective",
      direction: "lower",
      metric: "numeric",
      domain: has(/آب/) ? "water" : "energy",
    };
  }

  // Spin speed: higher dries better, but louder/shakier — objective with caveat.
  if (has(/دور موتور/, /دور در دقیقه/, /سرعت چرخش/, /دور چرخش/, /دور خشک/, /spin speed/)) {
    return {
      kind: "objective",
      direction: "higher",
      metric: "numeric",
      domain: "spin",
      caveat: "دور بالاتر معمولاً خشک‌کردن بهتری می‌دهد اما ممکن است صدا و لرزش بیشتری ایجاد کند.",
    };
  }

  // Cooling / heating capacity (BTU): higher output is objectively stronger.
  if (has(/btu/, /ظرفیت سرمایش/, /ظرفیت گرمایش/, /توان سرمایش/)) {
    return { kind: "objective", direction: "higher", metric: "numeric", domain: "cooling" };
  }

  // Suction power (vacuum cleaners): higher is stronger.
  if (has(/توان مکش/, /قدرت مکش/, /مکش/, /suction/)) {
    return { kind: "objective", direction: "higher", metric: "numeric", domain: "suction" };
  }

  // Ports / programs: more is generally better.
  if (has(/برنامه/)) {
    return { kind: "objective", direction: "higher", metric: "numeric", domain: "programs" };
  }
  if (has(/پورت/, /درگاه/, /usb/, /hdmi/, /port/)) {
    return { kind: "objective", direction: "higher", metric: "numeric", domain: "ports" };
  }

  // Capacity: bigger helps larger households, but it is preference-dependent.
  if (has(/حجم/, /ظرفیت/, /گنجایش/, /capacity/)) {
    return {
      kind: "preference",
      direction: "higher",
      metric: "numeric",
      domain: "capacity",
      caveat: "حجم مناسب به تعداد افراد خانواده و سبک استفاده شما بستگی دارد.",
    };
  }

  // Screen size: preference-dependent.
  if (has(/اندازه صفحه/, /قطر صفحه/, /سایز صفحه/, /اینچ/, /inch/, /screen size/)) {
    return {
      kind: "preference",
      direction: "higher",
      metric: "numeric",
      domain: "screen",
      caveat: "انتخاب اندازه به فاصله تماشا و سلیقه شما بستگی دارد.",
    };
  }

  return TEXTUAL_RULE;
}

function explanationFor(domain: SpecRule["domain"], direction: "higher" | "lower"): string {
  if (domain === "energy") return direction === "lower" ? "مصرف انرژی کمتر" : "کلاس انرژی بالاتر";
  if (domain === "water") return "مصرف آب کمتر";
  if (domain === "noise") return "صدای کمتر";
  if (domain === "spin") return "دور موتور بالاتر";
  if (domain === "programs") return "تعداد برنامه‌های بیشتر";
  if (domain === "ports") return "تعداد پورت‌ها بیشتر";
  if (domain === "suction") return "توان مکش بیشتر";
  if (domain === "cooling") return "توان سرمایش بیشتر";
  return direction === "lower" ? "مقدار کمتر بهتر است" : "مقدار بیشتر بهتر است";
}

function biggerLabelFor(domain: SpecRule["domain"]): string {
  if (domain === "screen") return "اندازه بزرگ‌تر";
  if (domain === "capacity") return "حجم/ظرفیت بیشتر";
  return "مقدار بیشتر";
}

/* ---------------------------------------------------------------------------
 * Row building
 * ------------------------------------------------------------------------ */

function buildRow(key: string, valueA: string | null, valueB: string | null): ComparisonRow {
  const base: ComparisonRow = {
    key,
    valueA,
    valueB,
    kind: "textual",
    winner: null,
    explanation: "",
  };

  // Missing on either side: never guess — UI renders "اطلاعات موجود نیست".
  if (!valueA || !valueB) return base;

  const rule = getSpecRule(key);
  if (rule.kind === "textual" || rule.direction === "none") return base;

  let aBetter: boolean;
  let equal: boolean;

  if (rule.metric === "energyClass") {
    const rankA = energyClassRank(valueA);
    const rankB = energyClassRank(valueB);
    if (rankA === null || rankB === null) return base;
    equal = rankA === rankB;
    aBetter = rankA > rankB;
  } else {
    const numA = parseNumeric(valueA);
    const numB = parseNumeric(valueB);
    if (numA === null || numB === null) return base;
    equal = Math.abs(numA - numB) < 1e-9;
    aBetter = equal ? false : rule.direction === "higher" ? numA > numB : numA < numB;
  }

  if (equal) {
    return { ...base, kind: rule.kind, winner: "tie", explanation: "مقدار یکسان" };
  }

  if (rule.kind === "preference") {
    return {
      ...base,
      kind: "preference",
      winner: null,
      explanation: PREFERENCE_LABEL,
      detail: `${biggerLabelFor(rule.domain)} در ${aBetter ? "محصول اول" : "محصول دوم"}`,
      caveat: rule.caveat,
    };
  }

  return {
    ...base,
    kind: "objective",
    winner: aBetter ? "a" : "b",
    explanation: explanationFor(rule.domain, rule.direction),
    caveat: rule.caveat,
  };
}

/**
 * Union of both products' spec keys (order preserved: A's keys first).
 * Only rows whose attribute exists somewhere are returned; the analysis is
 * applied per row and never invents a value that the DB does not contain.
 */
export function buildComparisonRows(a: ComparisonProduct, b: ComparisonProduct): ComparisonRow[] {
  const valueMapA = new Map<string, string>();
  for (const spec of a.specs) {
    const normalized = normalizeKey(spec.key);
    if (normalized && !valueMapA.has(normalized)) valueMapA.set(normalized, spec.value);
  }
  const valueMapB = new Map<string, string>();
  for (const spec of b.specs) {
    const normalized = normalizeKey(spec.key);
    if (normalized && !valueMapB.has(normalized)) valueMapB.set(normalized, spec.value);
  }

  const keys: { normalized: string; display: string }[] = [];
  const seen = new Set<string>();
  for (const spec of [...a.specs, ...b.specs]) {
    const normalized = normalizeKey(spec.key);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    keys.push({ normalized, display: spec.key.trim() });
  }

  return keys.map(({ normalized, display }) =>
    buildRow(display, valueMapA.get(normalized) ?? null, valueMapB.get(normalized) ?? null)
  );
}

/* ---------------------------------------------------------------------------
 * Conclusion
 * ------------------------------------------------------------------------ */

/**
 * Summarize row verdicts. An overall winner is named only when one product
 * clearly leads on more objective rows; otherwise the summary honestly says
 * the choice depends on the customer's priorities.
 */
export function buildConclusion(
  rows: ComparisonRow[],
  labelA: string,
  labelB: string
): ComparisonConclusion {
  const objective = rows.filter((r) => r.kind === "objective");
  const winsA = objective.filter((r) => r.winner === "a").length;
  const winsB = objective.filter((r) => r.winner === "b").length;
  const ties = objective.filter((r) => r.winner === "tie").length;
  const preferenceCount = rows.filter((r) => r.kind === "preference").length;
  const textualCount = rows.filter((r) => r.kind === "textual").length;

  const advantagesA = objective
    .filter((r) => r.winner === "a")
    .map((r) => `${r.key}: ${r.explanation}`);
  const advantagesB = objective
    .filter((r) => r.winner === "b")
    .map((r) => `${r.key}: ${r.explanation}`);

  const winner = winsA === winsB || objective.length === 0 ? null : winsA > winsB ? "a" : "b";
  let summary: string;

  if (objective.length === 0) {
    summary =
      "در مشخصات ثبت‌شدهٔ این دو محصول، مورد عددی قابل‌مقایسه‌ای یافت نشد؛ انتخاب بهتر به نیاز و اولویت شما بستگی دارد. کارشناسان بلو هوم در تماس تلفنی شما را راهنمایی می‌کنند.";
  } else if (winsA === winsB) {
    summary = `«${labelA}» و «${labelB}» در ${objective.length} مقایسهٔ عینی هم‌اندازه‌اند؛ هیچ‌یک برتری قطعی ندارد و انتخاب مناسب به اولویت‌های شما بستگی دارد.`;
  } else {
    const leaderTitle = winner === "a" ? labelA : labelB;
    const leaderWins = Math.max(winsA, winsB);
    const margin = Math.abs(winsA - winsB);
    summary =
      margin >= 2
        ? `«${leaderTitle}» با برتری در ${leaderWins} مورد از ${objective.length} مقایسهٔ عینی، گزینهٔ قوی‌تری است.`
        : `«${leaderTitle}» تنها با اختلاف یک مورد در مقایسه‌های عینی جلوتر است؛ تصمیم نهایی به اولویت‌های شما بستگی دارد.`;
  }

  if (preferenceCount > 0) {
    summary += ` همچنین ${preferenceCount} ویژگی صرفاً به اولویت خریدار بستگی دارد که در جدول مشخص شده است.`;
  }

  return {
    winsA,
    winsB,
    ties,
    objectiveCount: objective.length,
    preferenceCount,
    textualCount,
    advantagesA,
    advantagesB,
    winner,
    summary,
  };
}
