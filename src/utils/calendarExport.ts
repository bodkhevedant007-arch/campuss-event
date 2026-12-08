import { TYPE_LABELS } from '../data/seedListings';
import type { Listing } from '../types/campus';
import { hasTimeComponent, parseListingDate } from './dateUtils';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsDateTime(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${year}${month}${day}T${hour}${minute}00`;
}

function formatIcsDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

export function buildListingIcsContent(listing: Listing): string | null {
  const start = parseListingDate(listing.date);
  if (!start) return null;

  const hasTime = hasTimeComponent(listing.date);
  const stamp = formatIcsDateTime(new Date());

  let dtStartLine: string;
  let dtEndLine: string;

  if (hasTime) {
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    dtStartLine = `DTSTART:${formatIcsDateTime(start)}`;
    dtEndLine = `DTEND:${formatIcsDateTime(end)}`;
  } else {
    const nextDay = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 1,
    );
    dtStartLine = `DTSTART;VALUE=DATE:${formatIcsDateOnly(start)}`;
    dtEndLine = `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`;
  }

  const descriptionParts = [
    `${TYPE_LABELS[listing.type]} · ${listing.category}`,
    `Organizer: ${listing.organizer}`,
    listing.description,
  ];
  if (listing.link) {
    descriptionParts.push(`Link: ${listing.link}`);
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Campus Hub//Campus Portal//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(listing.id)}@campushub.local`,
    `DTSTAMP:${stamp}`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${escapeIcsText(listing.title)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n\n'))}`,
  ];

  if (listing.location) {
    lines.push(`LOCATION:${escapeIcsText(listing.location)}`);
  }
  if (listing.link) {
    lines.push(`URL:${listing.link}`);
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadListingIcs(listing: Listing): boolean {
  const content = buildListingIcsContent(listing);
  if (!content) return false;

  try {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug = listing.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug || 'campus-listing'}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
