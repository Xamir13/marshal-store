import { cn } from "@/lib/utils";

/**
 * Matches runs of Latin letters/digits (model codes, "4K UHD", "A++", USB…)
 * embedded in Persian sentences. A run starts and ends with an alphanumeric
 * character so surrounding Persian words and spaces stay untouched.
 */
const LTR_RUN = /[A-Za-z0-9](?:[A-Za-z0-9 .,\-+/%:()]*[A-Za-z0-9%+)])?/g;

interface BidiPart {
  text: string;
  ltr: boolean;
}

function splitBidi(text: string): BidiPart[] {
  const parts: BidiPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(LTR_RUN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push({ text: text.slice(lastIndex, start), ltr: false });
    }
    parts.push({ text: match[0], ltr: true });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), ltr: false });
  }
  return parts;
}

/**
 * Renders mixed Persian/English text without breaking RTL layout.
 * Latin/model runs get an inline dir="ltr" span so codes like "RS68A8810"
 * or "A++" stay readable instead of being scrambled by the bidi algorithm.
 */
export function BidiText({ text, className }: { text: string; className?: string }) {
  const parts = splitBidi(text);
  const hasLatin = parts.some((p) => p.ltr);

  if (!hasLatin) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.ltr ? (
          <span key={index} dir="ltr" className="inline">
            {part.text}
          </span>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </span>
  );
}

/** Compact chip for pure model/serial codes that are always LTR. */
export function LtrCode({ value, className }: { value: string; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block font-medium tracking-wide", className)}>
      {value}
    </span>
  );
}
