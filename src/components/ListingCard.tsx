import {
  ArrowUpRight,
  Bookmark,
  Calendar,
  Check,
  MapPin,
  MessageCircleQuestion,
  Star,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { getListingCampusPhoto } from '../data/campusPhotos';
import { TYPE_LABELS } from '../data/seedListings';
import type { Listing, ListingType } from '../types/campus';
import {
  formatAttendanceMetric,
  isAtCapacity,
  isAttendanceEnabled,
} from '../utils/attendanceUtils';
import { formatCompactDate, getRelativeDateInfo } from '../utils/dateUtils';

interface ListingCardProps {
  listing: Listing;
  isSaved: boolean;
  isAttending: boolean;
  isDeadlineContext?: boolean;
  index?: number;
  reviewSummary?: { count: number; avg: number };
  queryCount?: number;
  onToggleSave: (id: string) => void;
  onToggleAttend: (id: string) => void;
  onReview: (listing: Listing) => void;
  onQuery: (listing: Listing) => void;
  onSelect: (listing: Listing) => void;
}

const TYPE_TOP_ACCENT: Record<ListingType, string> = {
  event: 'bg-gradient-to-r from-blue-600 to-indigo-600',
  deadline: 'bg-gradient-to-r from-amber-500 to-orange-500',
  opportunity: 'bg-gradient-to-r from-emerald-500 to-teal-600',
};

const TYPE_LABEL_COLOR: Record<ListingType, string> = {
  event: 'text-blue-700',
  deadline: 'text-amber-700',
  opportunity: 'text-emerald-700',
};

const TYPE_HOVER_BORDER: Record<ListingType, string> = {
  event: 'hover:border-blue-300',
  deadline: 'hover:border-amber-300',
  opportunity: 'hover:border-emerald-300',
};

export function ListingCard({
  listing,
  isSaved,
  isAttending,
  isDeadlineContext = false,
  index = 0,
  reviewSummary,
  queryCount = 0,
  onToggleSave,
  onToggleAttend,
  onReview,
  onQuery,
  onSelect,
}: ListingCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = getListingCampusPhoto(listing);
  const relative = getRelativeDateInfo(listing.date);
  const compactDate = formatCompactDate(listing.date);
  const trackAttendance = isAttendanceEnabled(listing);
  const atCap = isAtCapacity(listing);
  const isEventCutoff = isDeadlineContext && listing.type === 'event';
  const accentColor = isEventCutoff
    ? 'bg-gradient-to-r from-amber-500 to-orange-500'
    : TYPE_TOP_ACCENT[listing.type];
  const labelColor = isEventCutoff ? 'text-amber-700' : TYPE_LABEL_COLOR[listing.type];
  const hoverBorder = isEventCutoff
    ? 'hover:border-amber-300'
    : TYPE_HOVER_BORDER[listing.type];
  const displayTypeLabel = isEventCutoff ? 'Event Last Date' : TYPE_LABELS[listing.type];

  const capacityRatio =
    listing.capacity && listing.capacity > 0
      ? Math.min(1, listing.attendanceCount / listing.capacity)
      : null;

  const progressBarColor = isAttending
    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
    : capacityRatio !== null && capacityRatio >= 0.85
      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
      : 'bg-gradient-to-r from-blue-600 to-indigo-600';

  const relativeTextClass =
    relative.tone === 'urgent'
      ? 'text-amber-700 font-medium'
      : relative.tone === 'past'
        ? 'text-slate-400'
        : 'text-slate-500';

  const staggerDelay = Math.min(index, 6) * 0.025;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{
        duration: 0.2,
        delay: staggerDelay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between ${hoverBorder} hover:shadow-md transition-[box-shadow,border-color] duration-150 ease-out`}
    >
      {/* Top hairline type accent + Campus Photo Header */}
      <div>
        <div className={`h-1 w-full ${accentColor}`} aria-hidden="true" />
        <button
          type="button"
          onClick={() => onSelect(listing)}
          aria-label={`View photo and details for ${listing.title}`}
          className="relative block w-full h-40 bg-slate-100 overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700"
        >
          {!imgFailed ? (
            <img
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-xs font-medium text-slate-600"
            >
              {listing.category}
            </div>
          )}
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Top unboxed metadata row + bookmark button */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 min-w-0 pt-0.5">
              <span className={`font-semibold ${labelColor}`}>
                {displayTypeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{listing.category}</span>
              <span aria-hidden="true">·</span>
              <span className={`tabular-nums ${relativeTextClass}`}>
                {relative.label}
              </span>
            </div>

            <div className="flex items-center gap-0.5 -mr-1.5 -mt-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleSave(listing.id)}
                aria-pressed={isSaved}
                aria-label={
                  isSaved
                    ? `Remove ${listing.title} from saved items`
                    : `Save ${listing.title}`
                }
                title={isSaved ? 'Saved' : 'Save item'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 transition-colors duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer ${
                  isSaved
                    ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                <motion.span
                  key={isSaved ? 'saved' : 'unsaved'}
                  initial={{ scale: 0.78 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="inline-flex"
                >
                  <Bookmark
                    className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </motion.span>
              </button>

              <button
                type="button"
                onClick={() => onReview(listing)}
                aria-label={`Review ${listing.title}`}
                title={
                  reviewSummary && reviewSummary.count > 0
                    ? `${reviewSummary.avg.toFixed(1)} stars (${reviewSummary.count} ${
                        reviewSummary.count === 1 ? 'review' : 'reviews'
                      }) · Write a review`
                    : 'Write a review'
                }
                className={`inline-flex items-center justify-center gap-1 h-9 px-2 rounded-lg shrink-0 transition-colors duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer tabular-nums text-xs font-medium ${
                  reviewSummary && reviewSummary.count > 0
                    ? 'text-amber-700 bg-amber-50/80 hover:bg-amber-100'
                    : 'text-slate-400 hover:text-amber-700 hover:bg-amber-50'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${
                    reviewSummary && reviewSummary.count > 0 ? 'fill-amber-500 text-amber-500' : ''
                  }`}
                  aria-hidden="true"
                />
                {reviewSummary && reviewSummary.count > 0 && (
                  <span>{reviewSummary.avg.toFixed(1)}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onQuery(listing)}
                aria-label={`Event queries for ${listing.title}`}
                title={
                  queryCount > 0
                    ? `${queryCount} ${queryCount === 1 ? 'query' : 'queries'} · Ask or view Q&A`
                    : 'Ask an event query'
                }
                className={`inline-flex items-center justify-center gap-1 h-9 px-2 rounded-lg shrink-0 transition-colors duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer tabular-nums text-xs font-medium ${
                  queryCount > 0
                    ? 'text-blue-700 bg-blue-50/80 hover:bg-blue-100'
                    : 'text-slate-400 hover:text-blue-700 hover:bg-blue-50'
                }`}
              >
                <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" />
                {queryCount > 0 && <span>{queryCount}</span>}
              </button>
            </div>
          </div>

          {/* Title trigger for detail modal */}
          <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
            <button
              type="button"
              onClick={() => onSelect(listing)}
              className="text-left group-hover:text-blue-700 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm cursor-pointer"
            >
              {listing.title}
            </button>
          </h3>

          <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">
            {listing.description}
          </p>
        </div>

        {/* Footer metadata & actions */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 min-w-0 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isEventCutoff ? `Last date: ${compactDate}` : compactDate}
              </span>
            </div>

            {trackAttendance && (
              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="flex items-center gap-1.5 text-slate-700 font-medium tabular-nums">
                  <Users className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>{formatAttendanceMetric(listing)}</span>
                </div>
                {capacityRatio !== null && (
                  <div
                    className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden"
                    aria-hidden="true"
                  >
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: capacityRatio }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full w-full origin-left rounded-full ${progressBarColor}`}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-500 min-w-0">
              {listing.location ? (
                <>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{listing.location}</span>
                </>
              ) : (
                <span className="truncate">{listing.organizer}</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {trackAttendance && (
                <button
                  type="button"
                  onClick={() => onToggleAttend(listing.id)}
                  disabled={!isAttending && atCap}
                  aria-pressed={isAttending}
                  aria-label={
                    isAttending
                      ? `Cancel participation in ${listing.title}`
                      : `Participate in ${listing.title}`
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium rounded-md transition-colors active:scale-95 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isAttending
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-blue-50 text-blue-700 border border-blue-200/80 hover:bg-blue-100'
                  }`}
                >
                  {isAttending && (
                    <motion.span
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                      className="inline-flex"
                    >
                      <Check className="w-3 h-3" aria-hidden="true" />
                    </motion.span>
                  )}
                  <span>
                    {isAttending ? 'Participating' : atCap ? 'Full' : 'Participate'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSelect(listing)}
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm cursor-pointer"
              >
                <span>Details</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
