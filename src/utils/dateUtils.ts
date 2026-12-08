/**
 * Parses YYYY-MM-DD or YYYY-MM-DDTHH:mm safely in local time
 * so date-only strings never shift a day earlier across UTC offsets.
 */
export function parseListingDate(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;

  const trimmed = dateStr.trim();
  const dateTimeMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(trimmed);
  if (dateTimeMatch) {
    const year = Number(dateTimeMatch[1]);
    const month = Number(dateTimeMatch[2]) - 1;
    const day = Number(dateTimeMatch[3]);
    const hour = dateTimeMatch[4] !== undefined ? Number(dateTimeMatch[4]) : 23;
    const minute = dateTimeMatch[5] !== undefined ? Number(dateTimeMatch[5]) : 59;
    const parsed = new Date(year, month, day, hour, minute, 0, 0);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month ||
      parsed.getDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function hasTimeComponent(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dateStr.trim());
}

export function extractDatePart(dateStr: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(dateStr.trim());
  return match ? match[1] : '';
}

export function extractTimePart(dateStr: string): string {
  const match = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})$/.exec(dateStr.trim());
  return match ? match[1] : '';
}

export function combineDateAndTime(datePart: string, timePart: string): string {
  const cleanDate = datePart.trim();
  const cleanTime = timePart.trim();
  if (!cleanDate) return '';
  return cleanTime ? `${cleanDate}T${cleanTime}` : cleanDate;
}

export function formatDisplayDate(dateStr: string): string {
  const parsed = parseListingDate(dateStr);
  if (!parsed) return dateStr;

  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);

  if (!hasTimeComponent(dateStr)) {
    return dateFormatted;
  }

  const timeFormatted = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);

  return `${dateFormatted} at ${timeFormatted}`;
}

export function formatCompactDate(dateStr: string): string {
  const parsed = parseListingDate(dateStr);
  if (!parsed) return dateStr;

  const dateFormatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);

  if (!hasTimeComponent(dateStr)) {
    return dateFormatted;
  }

  const timeFormatted = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed);

  return `${dateFormatted} · ${timeFormatted}`;
}

export interface RelativeDateInfo {
  label: string;
  tone: 'urgent' | 'upcoming' | 'past';
  diffDays: number;
}

export function getRelativeDateInfo(dateStr: string): RelativeDateInfo {
  const parsed = parseListingDate(dateStr);
  if (!parsed) {
    return { label: 'Date TBD', tone: 'upcoming', diffDays: 0 };
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((targetStart.getTime() - todayStart.getTime()) / msPerDay);

  if (diffDays < 0) {
    const absDays = Math.abs(diffDays);
    return {
      label: absDays === 1 ? 'Yesterday' : `${absDays} days ago`,
      tone: 'past',
      diffDays,
    };
  }

  if (diffDays === 0) {
    return { label: 'Today', tone: 'urgent', diffDays: 0 };
  }

  if (diffDays === 1) {
    return { label: 'Tomorrow', tone: 'urgent', diffDays: 1 };
  }

  if (diffDays <= 5) {
    return { label: `In ${diffDays} days`, tone: 'urgent', diffDays };
  }

  return { label: `In ${diffDays} days`, tone: 'upcoming', diffDays };
}

export function isUpcomingOrToday(dateStr: string): boolean {
  const info = getRelativeDateInfo(dateStr);
  return info.diffDays >= 0;
}

export function addDaysToTodayIso(daysOffset: number, time?: string): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  const base = `${year}-${month}-${day}`;
  return time ? `${base}T${time}` : base;
}
