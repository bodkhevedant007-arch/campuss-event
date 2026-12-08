import type { Listing } from '../types/campus';

/**
 * Returns the explicit last date to participate/register for an event,
 * falling back to the event's scheduled date when no separate cutoff is set.
 */
export function getEventLastDate(listing: Listing): string {
  return listing.lastDate && listing.lastDate.trim()
    ? listing.lastDate.trim()
    : listing.date;
}

/**
 * Projects all listings that belong in the Deadlines view:
 * 1) Explicit academic deadlines (`type === 'deadline'`)
 * 2) Last dates of all events (`type === 'event'`), mapped so their effective date is their last date.
 */
export function buildDeadlineListings(listings: Listing[]): Listing[] {
  const result: Listing[] = [];
  for (const item of listings) {
    if (item.type === 'deadline') {
      result.push(item);
    } else if (item.type === 'event') {
      result.push({
        ...item,
        date: getEventLastDate(item),
      });
    }
  }
  return result;
}
