import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  CalendarDays,
  Check,
  Clock,
  MessageCircleQuestion,
  Star,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { TYPE_LABELS } from '../data/seedListings';
import type { Listing, ListingType } from '../types/campus';
import {
  formatAttendanceMetric,
  isAtCapacity,
  isAttendanceEnabled,
} from '../utils/attendanceUtils';
import { formatCompactDate, getRelativeDateInfo } from '../utils/dateUtils';

interface ListingTableViewProps {
  listings: Listing[];
  savedIdSet: Set<string>;
  attendingIdSet: Set<string>;
  reviewStatsMap?: Map<string, { count: number; avg: number }>;
  queryCountMap?: Map<string, number>;
  onToggleSave: (id: string) => void;
  onToggleAttend: (id: string) => void;
  onReview: (listing: Listing) => void;
  onQuery: (listing: Listing) => void;
  onSelect: (listing: Listing) => void;
  showTypeColumn?: boolean;
  isDeadlineContext?: boolean;
}

const TYPE_ICON_BOX: Record<
  ListingType,
  { bg: string; iconColor: string; Icon: typeof CalendarDays }
> = {
  event: {
    bg: 'bg-blue-50 border-blue-200/80',
    iconColor: 'text-blue-700',
    Icon: CalendarDays,
  },
  deadline: {
    bg: 'bg-amber-50 border-amber-200/80',
    iconColor: 'text-amber-700',
    Icon: Clock,
  },
  opportunity: {
    bg: 'bg-emerald-50 border-emerald-200/80',
    iconColor: 'text-emerald-700',
    Icon: Briefcase,
  },
};

export function ListingTableView({
  listings,
  savedIdSet,
  attendingIdSet,
  reviewStatsMap,
  queryCountMap,
  onToggleSave,
  onToggleAttend,
  onReview,
  onQuery,
  onSelect,
  showTypeColumn = true,
  isDeadlineContext = false,
}: ListingTableViewProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th scope="col" className="py-3.5 px-5">
                Listing
              </th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">
                {showTypeColumn ? 'Type & Category' : 'Category'}
              </th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap">
                Date
              </th>
              <th scope="col" className="py-3.5 px-4">
                Location
              </th>
              <th scope="col" className="py-3.5 px-4 whitespace-nowrap text-right">
                Attendance
              </th>
              <th scope="col" className="py-3.5 px-5 whitespace-nowrap text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {listings.map((listing, index) => {
              const isSaved = savedIdSet.has(listing.id);
              const isAttending = attendingIdSet.has(listing.id);
              const reviewSummary = reviewStatsMap?.get(listing.id);
              const queryCount = queryCountMap?.get(listing.id) ?? 0;
              const relative = getRelativeDateInfo(listing.date);
              const trackAttendance = isAttendanceEnabled(listing);
              const atCap = isAtCapacity(listing);
              const typeMeta = TYPE_ICON_BOX[listing.type];
              const TypeIcon = typeMeta.Icon;

              const capacityRatio =
                listing.capacity && listing.capacity > 0
                  ? Math.min(1, listing.attendanceCount / listing.capacity)
                  : null;

              const progressColor = isAttending
                ? 'bg-emerald-600'
                : capacityRatio !== null && capacityRatio >= 0.85
                  ? 'bg-amber-600'
                  : 'bg-blue-600';

              const relativeClass =
                relative.tone === 'urgent'
                  ? 'text-amber-700 font-medium'
                  : relative.tone === 'past'
                    ? 'text-slate-400'
                    : 'text-slate-600';

              return (
                <motion.tr
                  key={listing.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.16,
                    delay: Math.min(index, 8) * 0.02,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="hover:bg-slate-50/90 transition-colors duration-150"
                >
                  {/* Listing Title & Organizer */}
                  <td className="py-4 px-5 max-w-xs">
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg border shrink-0 ${typeMeta.bg}`}
                        aria-hidden="true"
                      >
                        <TypeIcon className={`w-4 h-4 ${typeMeta.iconColor}`} />
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelect(listing)}
                          className="font-display font-semibold text-slate-900 hover:text-blue-700 text-left leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm cursor-pointer"
                        >
                          {listing.title}
                        </button>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {listing.organizer}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Type & Category */}
                  <td className="py-4 px-4 whitespace-nowrap text-[13px] text-slate-700">
                    {showTypeColumn ? (
                      <span>
                        <span className="font-medium text-slate-900">
                          {isDeadlineContext && listing.type === 'event'
                            ? 'Event Last Date'
                            : TYPE_LABELS[listing.type]}
                        </span>
                        <span className="mx-1.5 text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span>{listing.category}</span>
                      </span>
                    ) : (
                      <span>{listing.category}</span>
                    )}
                  </td>

                  {/* Date */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="text-[13px] text-slate-900 tabular-nums">
                      {isDeadlineContext && listing.type === 'event'
                        ? `Last date: ${formatCompactDate(listing.date)}`
                        : formatCompactDate(listing.date)}
                    </div>
                    <div className={`text-xs tabular-nums mt-0.5 ${relativeClass}`}>
                      {relative.label}
                    </div>
                  </td>

                  {/* Location */}
                  <td className="py-4 px-4 max-w-[220px]">
                    <span className="text-[13px] text-slate-700 truncate block">
                      {listing.location || '—'}
                    </span>
                  </td>

                  {/* Attendance Column */}
                  <td className="py-4 px-4 whitespace-nowrap text-right">
                    {trackAttendance ? (
                      <div className="inline-flex items-center justify-end gap-3">
                        <div className="flex flex-col items-end gap-1">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-800 tabular-nums">
                            <Users
                              className="w-3.5 h-3.5 text-slate-400"
                              aria-hidden="true"
                            />
                            <span>{formatAttendanceMetric(listing)}</span>
                          </span>
                          {capacityRatio !== null && (
                            <div
                              className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden"
                              aria-hidden="true"
                            >
                              <motion.div
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: capacityRatio }}
                                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                className={`h-full w-full origin-left rounded-full ${progressColor}`}
                              />
                            </div>
                          )}
                        </div>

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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors active:scale-95 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isAttending
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-blue-50 text-blue-700 border border-blue-200/80 hover:bg-blue-100'
                          }`}
                        >
                          {isAttending && (
                            <Check className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>
                            {isAttending
                              ? 'Participating'
                              : atCap
                                ? 'Full'
                                : 'Participate'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 tabular-nums">—</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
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
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer ${
                          isSaved
                            ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onReview(listing)}
                        aria-label={`Review ${listing.title}`}
                        title={
                          reviewSummary && reviewSummary.count > 0
                            ? `${reviewSummary.avg.toFixed(1)} stars (${reviewSummary.count} reviews) · Write a review`
                            : 'Write a review'
                        }
                        className={`inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer text-xs font-medium tabular-nums ${
                          reviewSummary && reviewSummary.count > 0
                            ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                            : 'text-slate-400 hover:text-amber-700 hover:bg-amber-50'
                        }`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            reviewSummary && reviewSummary.count > 0
                              ? 'fill-amber-500 text-amber-500'
                              : ''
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
                        className={`inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer text-xs font-medium tabular-nums ${
                          queryCount > 0
                            ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                            : 'text-slate-400 hover:text-blue-700 hover:bg-blue-50'
                        }`}
                      >
                        <MessageCircleQuestion className="w-4 h-4" aria-hidden="true" />
                        {queryCount > 0 && <span>{queryCount}</span>}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelect(listing)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
