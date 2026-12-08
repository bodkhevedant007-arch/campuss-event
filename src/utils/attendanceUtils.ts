import type { Listing } from '../types/campus';

export function isAttendanceEnabled(listing: Listing): boolean {
  return (
    listing.type === 'event' ||
    listing.type === 'opportunity' ||
    listing.attendanceCount > 0 ||
    listing.capacity !== null
  );
}

export function formatAttendanceMetric(listing: Listing): string {
  if (!isAttendanceEnabled(listing)) {
    return '—';
  }
  if (listing.capacity !== null) {
    return `${listing.attendanceCount} / ${listing.capacity}`;
  }
  return `${listing.attendanceCount}`;
}

export function isAtCapacity(listing: Listing): boolean {
  return (
    listing.capacity !== null && listing.attendanceCount >= listing.capacity
  );
}
