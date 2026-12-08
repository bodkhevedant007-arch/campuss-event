import { createSeedNotices } from '../data/campusResources';
import { createSeedListings } from '../data/seedListings';
import { createSeedQueries, QUERY_CATEGORIES } from '../data/seedQueries';
import { createSeedReviews } from '../data/seedReviews';
import type {
  CampusNotice,
  CampusQuery,
  CampusReview,
  Listing,
  ListingType,
  NoticeCategory,
  QueryCategory,
  QueryReply,
  StudentUser,
} from '../types/campus';

const LISTINGS_STORAGE_KEY = 'campus_hub_listings_v1';
const SAVED_STORAGE_KEY = 'campus_hub_saved_ids_v1';
const ATTENDING_STORAGE_KEY = 'campus_hub_attending_ids_v1';
const NOTICES_STORAGE_KEY = 'campus_hub_notices_v1';
const REVIEWS_STORAGE_KEY = 'campus_hub_reviews_v1';
const QUERIES_STORAGE_KEY = 'campus_hub_queries_v1';
const USER_STORAGE_KEY = 'campus_hub_user_v1';

const VALID_TYPES: ReadonlySet<string> = new Set<ListingType>([
  'event',
  'deadline',
  'opportunity',
]);

const VALID_NOTICE_CATEGORIES: ReadonlySet<string> = new Set<NoticeCategory>([
  'Library',
  'Transit',
  'Operations',
  'Health',
  'General',
]);

const SEED_LOOKUP = new Map(
  createSeedListings().map((item) => [item.id, item]),
);

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function sanitizeNonNegativeInt(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return fallback;
}

function sanitizeCapacity(value: unknown, fallback: number | null): number | null {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.floor(value);
  }
  return fallback;
}

function isValidListingRecord(item: unknown): item is Listing {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return false;
  if (typeof candidate.type !== 'string' || !VALID_TYPES.has(candidate.type)) return false;
  if (typeof candidate.title !== 'string' || !candidate.title.trim()) return false;
  if (typeof candidate.description !== 'string' || !candidate.description.trim()) return false;
  if (typeof candidate.date !== 'string' || !candidate.date.trim()) return false;
  if (typeof candidate.category !== 'string' || !candidate.category.trim()) return false;

  return true;
}

function normalizeListing(raw: Listing): Listing {
  const cleanId = raw.id.trim();
  const seedMatch = SEED_LOOKUP.get(cleanId);
  const safeLink =
    typeof raw.link === 'string' && isSafeHttpUrl(raw.link) ? raw.link.trim() : '';

  const fallbackCount = seedMatch ? seedMatch.attendanceCount : 0;
  const fallbackCapacity = seedMatch ? seedMatch.capacity : null;
  const rawLastDate = sanitizeString(
    (raw as unknown as Record<string, unknown>).lastDate,
    seedMatch?.lastDate ?? '',
  );

  return {
    id: cleanId,
    type: raw.type,
    title: raw.title.trim(),
    description: raw.description.trim(),
    date: raw.date.trim(),
    ...(rawLastDate ? { lastDate: rawLastDate } : {}),
    category: raw.category.trim(),
    location: sanitizeString(raw.location),
    link: safeLink,
    organizer: sanitizeString(raw.organizer, 'Campus Organizer'),
    attendanceCount: sanitizeNonNegativeInt(
      (raw as unknown as Record<string, unknown>).attendanceCount,
      fallbackCount,
    ),
    capacity: sanitizeCapacity(
      (raw as unknown as Record<string, unknown>).capacity,
      fallbackCapacity,
    ),
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
    updatedAt: sanitizeString(raw.updatedAt, new Date().toISOString()),
  };
}

export interface LoadListingsResult {
  listings: Listing[];
  recoveredFromError: boolean;
}

export function loadListings(): LoadListingsResult {
  try {
    const raw = window.localStorage.getItem(LISTINGS_STORAGE_KEY);
    if (raw === null) {
      const seeded = createSeedListings();
      saveListings(seeded);
      return { listings: seeded, recoveredFromError: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createSeedListings();
      saveListings(seeded);
      return { listings: seeded, recoveredFromError: true };
    }

    const validListings = parsed.filter(isValidListingRecord).map(normalizeListing);

    if (parsed.length > 0 && validListings.length === 0) {
      const seeded = createSeedListings();
      saveListings(seeded);
      return { listings: seeded, recoveredFromError: true };
    }

    return {
      listings: validListings,
      recoveredFromError: validListings.length !== parsed.length,
    };
  } catch {
    const seeded = createSeedListings();
    saveListings(seeded);
    return { listings: seeded, recoveredFromError: true };
  }
}

export function saveListings(listings: Listing[]): boolean {
  try {
    window.localStorage.setItem(LISTINGS_STORAGE_KEY, JSON.stringify(listings));
    return true;
  } catch {
    return false;
  }
}

function loadValidatedIdList(storageKey: string, validListingIds: Set<string>): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const deduped = new Set<string>();
    for (const entry of parsed) {
      if (typeof entry === 'string' && validListingIds.has(entry)) {
        deduped.add(entry);
      }
    }
    return Array.from(deduped);
  } catch {
    return [];
  }
}

export function loadSavedIds(validListingIds: Set<string>): string[] {
  return loadValidatedIdList(SAVED_STORAGE_KEY, validListingIds);
}

export function saveSavedIds(savedIds: string[]): boolean {
  try {
    window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    return true;
  } catch {
    return false;
  }
}

export function loadAttendingIds(validListingIds: Set<string>): string[] {
  return loadValidatedIdList(ATTENDING_STORAGE_KEY, validListingIds);
}

export function saveAttendingIds(attendingIds: string[]): boolean {
  try {
    window.localStorage.setItem(ATTENDING_STORAGE_KEY, JSON.stringify(attendingIds));
    return true;
  } catch {
    return false;
  }
}

function isValidNoticeRecord(item: unknown): item is CampusNotice {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return false;
  if (typeof c.title !== 'string' || !c.title.trim()) return false;
  if (typeof c.body !== 'string' || !c.body.trim()) return false;
  return true;
}

function normalizeNotice(raw: CampusNotice): CampusNotice {
  const category = VALID_NOTICE_CATEGORIES.has(raw.category)
    ? raw.category
    : 'General';
  return {
    id: raw.id.trim(),
    title: raw.title.trim(),
    body: raw.body.trim(),
    department: sanitizeString(raw.department, 'Campus Administration'),
    category,
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
  };
}

export function loadNotices(): CampusNotice[] {
  try {
    const raw = window.localStorage.getItem(NOTICES_STORAGE_KEY);
    if (raw === null) {
      const seeded = createSeedNotices();
      saveNotices(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createSeedNotices();
      saveNotices(seeded);
      return seeded;
    }

    const valid = parsed.filter(isValidNoticeRecord).map(normalizeNotice);
    if (parsed.length > 0 && valid.length === 0) {
      const seeded = createSeedNotices();
      saveNotices(seeded);
      return seeded;
    }

    return valid;
  } catch {
    const seeded = createSeedNotices();
    saveNotices(seeded);
    return seeded;
  }
}

export function saveNotices(notices: CampusNotice[]): boolean {
  try {
    window.localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(notices));
    return true;
  } catch {
    return false;
  }
}

export function loadStudentUser(): StudentUser | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const c = parsed as Record<string, unknown>;
    if (typeof c.name !== 'string' || !c.name.trim()) return null;
    if (typeof c.email !== 'string' || !c.email.trim()) return null;
    return {
      name: c.name.trim(),
      email: c.email.trim(),
      studentId: sanitizeString(c.studentId, 'STU-2026'),
      major: sanitizeString(c.major, 'Undergraduate'),
      loggedInAt: sanitizeString(c.loggedInAt, new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function saveStudentUser(user: StudentUser | null): boolean {
  try {
    if (user === null) {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    }
    return true;
  } catch {
    return false;
  }
}

function isValidReviewRecord(item: unknown): item is CampusReview {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return false;
  if (typeof c.reviewerName !== 'string' || !c.reviewerName.trim()) return false;
  if (typeof c.comment !== 'string' || !c.comment.trim()) return false;
  if (typeof c.rating !== 'number' || !Number.isFinite(c.rating)) return false;
  return true;
}

function normalizeReview(raw: CampusReview): CampusReview {
  const clampedRating = Math.min(5, Math.max(1, Math.round(raw.rating)));
  return {
    id: raw.id.trim(),
    listingId: typeof raw.listingId === 'string' && raw.listingId.trim() ? raw.listingId.trim() : null,
    listingTitle: sanitizeString(raw.listingTitle, 'Campus Experience'),
    reviewerName: raw.reviewerName.trim(),
    reviewerRole: sanitizeString(raw.reviewerRole, 'Campus Student'),
    rating: clampedRating,
    comment: raw.comment.trim(),
    helpfulCount: sanitizeNonNegativeInt(raw.helpfulCount, 0),
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
  };
}

export function loadReviews(): CampusReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (raw === null) {
      const seeded = createSeedReviews();
      saveReviews(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createSeedReviews();
      saveReviews(seeded);
      return seeded;
    }

    const valid = parsed.filter(isValidReviewRecord).map(normalizeReview);
    if (parsed.length > 0 && valid.length === 0) {
      const seeded = createSeedReviews();
      saveReviews(seeded);
      return seeded;
    }

    return valid;
  } catch {
    const seeded = createSeedReviews();
    saveReviews(seeded);
    return seeded;
  }
}

export function saveReviews(reviews: CampusReview[]): boolean {
  try {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    return true;
  } catch {
    return false;
  }
}

const VALID_QUERY_CATEGORIES: ReadonlySet<string> = new Set<QueryCategory>(
  QUERY_CATEGORIES,
);

function isValidQueryReply(item: unknown): item is QueryReply {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return false;
  if (typeof c.authorName !== 'string' || !c.authorName.trim()) return false;
  if (typeof c.body !== 'string' || !c.body.trim()) return false;
  return true;
}

function normalizeQueryReply(raw: QueryReply): QueryReply {
  return {
    id: raw.id.trim(),
    authorName: raw.authorName.trim(),
    authorRole: sanitizeString(raw.authorRole, 'Campus Member'),
    isOrganizer: Boolean(raw.isOrganizer),
    body: raw.body.trim(),
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
  };
}

function isValidQueryRecord(item: unknown): item is CampusQuery {
  if (!item || typeof item !== 'object') return false;
  const c = item as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return false;
  if (typeof c.authorName !== 'string' || !c.authorName.trim()) return false;
  if (typeof c.question !== 'string' || !c.question.trim()) return false;
  return true;
}

function normalizeQuery(raw: CampusQuery): CampusQuery {
  const category = VALID_QUERY_CATEGORIES.has(raw.category)
    ? raw.category
    : 'General';
  const rawReplies = Array.isArray(raw.replies) ? raw.replies : [];
  return {
    id: raw.id.trim(),
    listingId:
      typeof raw.listingId === 'string' && raw.listingId.trim()
        ? raw.listingId.trim()
        : null,
    listingTitle: sanitizeString(raw.listingTitle, 'General Campus Event'),
    category,
    authorName: raw.authorName.trim(),
    authorRole: sanitizeString(raw.authorRole, 'Campus Student'),
    question: raw.question.trim(),
    upvoteCount: sanitizeNonNegativeInt(raw.upvoteCount, 0),
    replies: rawReplies.filter(isValidQueryReply).map(normalizeQueryReply),
    createdAt: sanitizeString(raw.createdAt, new Date().toISOString()),
  };
}

export function loadQueries(): CampusQuery[] {
  try {
    const raw = window.localStorage.getItem(QUERIES_STORAGE_KEY);
    if (raw === null) {
      const seeded = createSeedQueries();
      saveQueries(seeded);
      return seeded;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createSeedQueries();
      saveQueries(seeded);
      return seeded;
    }

    const valid = parsed.filter(isValidQueryRecord).map(normalizeQuery);
    if (parsed.length > 0 && valid.length === 0) {
      const seeded = createSeedQueries();
      saveQueries(seeded);
      return seeded;
    }

    return valid;
  } catch {
    const seeded = createSeedQueries();
    saveQueries(seeded);
    return seeded;
  }
}

export function saveQueries(queries: CampusQuery[]): boolean {
  try {
    window.localStorage.setItem(QUERIES_STORAGE_KEY, JSON.stringify(queries));
    return true;
  } catch {
    return false;
  }
}

export function resetStorageToSeed(): {
  listings: Listing[];
  notices: CampusNotice[];
  reviews: CampusReview[];
  queries: CampusQuery[];
} {
  const seededListings = createSeedListings();
  const seededNotices = createSeedNotices();
  const seededReviews = createSeedReviews();
  const seededQueries = createSeedQueries();
  saveListings(seededListings);
  saveSavedIds([]);
  saveAttendingIds([]);
  saveNotices(seededNotices);
  saveReviews(seededReviews);
  saveQueries(seededQueries);
  return {
    listings: seededListings,
    notices: seededNotices,
    reviews: seededReviews,
    queries: seededQueries,
  };
}
