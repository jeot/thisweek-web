import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

// the following links are full documentation on how should it be implemented.
// here we simplify as much as possible!
// https://unicode.org/reports/tr9/
// https://www.unicode.org/Public/UNIDATA/extracted/DerivedBidiClass.txt

export function getSmartTextDirection(text: string): 'ltr' | 'rtl' {
  const defaultDirection: 'ltr' | 'rtl' = 'ltr';
  if (!text || text.length === 0) return defaultDirection;

  // Regex to match "non-directional" characters: numbers, symbols, emojis, etc.
  const ignoreRegex = /[\s\d!-\/:-@\[\\\]_{-~\u200C-\u200F\u2000-\u27BF\u{1F000}-\u{1FFFF}\u0660-\u0669\u06F0-\u06F9\u060C\uFEFF\u061B\u061F\u00A9\u00AE\uFE0F?]/gu;

  // Remove ignored characters from the start
  const meaningfulText = text.trim().replace(ignoreRegex, '');
  if (!meaningfulText || meaningfulText.length === 0) return defaultDirection;

  const firstChar = meaningfulText[0];
  const code = firstChar.codePointAt(0);
  if (code === undefined) return defaultDirection;

  const rtlRanges = [
    [0x0590, 0x08FF],
    [0xFB1D, 0xFDFF],
    [0xFE70, 0xFEFF],
    [0x10800, 0x10FFF],
  ];

  for (const [start, end] of rtlRanges) {
    if (code >= start && code <= end) {
      return 'rtl';
    }
  }

  return 'ltr';
}

export function timeToISO(time?: number | string, weekOffset: number = 0) {
  const date = new Date(time ?? Date.now());
  // Shift by local calendar days. A fixed 168 hours can land in the wrong
  // week near midnight when daylight saving time starts or ends.
  if (weekOffset !== 0) {
    const weekday = date.getDay();
    date.setDate(date.getDate() + weekOffset * 7);
    // Some zones skip the last hour of the day. If the requested local
    // time rolled into tomorrow, use the last instant of the intended day.
    if (date.getDay() !== weekday) {
      const midnight = date.setHours(0, 0, 0, 0);
      date.setTime(midnight - 1);
    }
  }
  return date.toISOString();
}

export function oneSecondLess(isoTime: string) {
  const ms = new Date(isoTime).getTime();
  const newIso = new Date(ms - 1000).toISOString();
  return newIso;
}

export function decreaseIsoTime(isoTime: string, reduce_ms: number) {
  const ms = new Date(isoTime).getTime();
  const newIso = new Date(ms - reduce_ms).toISOString();
  return newIso;
}

export function minIsoTime(a: string, b: string): string {
  return new Date(a).getTime() < new Date(b).getTime() ? a : b;
}

export function maxIsoTime(a: string, b: string): string {
  return new Date(a).getTime() > new Date(b).getTime() ? a : b;
}

// timeout helper
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("timeout")), ms)
  );
  return Promise.race([promise, timeout]) as Promise<T>;
}
