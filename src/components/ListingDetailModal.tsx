import {
  Bookmark,
  Building2,
  Calendar,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircleQuestion,
  MessageSquarePlus,
  Pencil,
  Send,
  Star,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getListingCampusPhoto } from '../data/campusPhotos';
import { TYPE_LABELS } from '../data/seedListings';
import { QUERY_CATEGORIES } from '../data/seedQueries';
import type {
  CampusQuery,
  CampusReview,
  Listing,
  ListingType,
  QueryCategory,
  StudentUser,
} from '../types/campus';
import {
  formatAttendanceMetric,
  isAtCapacity,
  isAttendanceEnabled,
} from '../utils/attendanceUtils';
import { downloadListingIcs } from '../utils/calendarExport';
import { formatDisplayDate, getRelativeDateInfo } from '../utils/dateUtils';
import { getEventLastDate } from '../utils/deadlineUtils';
import { isSafeHttpUrl } from '../utils/storage';

interface ListingDetailModalProps {
  listing: Listing | null;
  isSaved: boolean;
  isAttending: boolean;
  reviews: CampusReview[];
  helpfulReviewIdSet: Set<string>;
  queries: CampusQuery[];
  upvotedQueryIdSet: Set<string>;
  currentUser: StudentUser | null;
  initialOpenReview?: boolean;
  initialOpenQuery?: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onToggleAttend: (id: string) => void;
  onAddReview: (input: {
    listingId: string | null;
    listingTitle: string;
    reviewerName: string;
    reviewerRole: string;
    rating: number;
    comment: string;
  }) => void;
  onToggleHelpfulReview: (id: string) => void;
  onAddQuery: (input: {
    listingId: string | null;
    listingTitle: string;
    category: QueryCategory;
    authorName: string;
    authorRole: string;
    question: string;
  }) => void;
  onAddQueryReply: (
    queryId: string,
    reply: {
      authorName: string;
      authorRole: string;
      isOrganizer: boolean;
      body: string;
    },
  ) => void;
  onToggleUpvoteQuery: (id: string) => void;
  onEdit: (listing: Listing) => void;
  onDelete: (listing: Listing) => void;
}

const TYPE_TOP_ACCENT: Record<ListingType, string> = {
  event: 'bg-blue-600',
  deadline: 'bg-amber-600',
  opportunity: 'bg-emerald-600',
};

export function ListingDetailModal({
  listing,
  isSaved,
  isAttending,
  reviews,
  helpfulReviewIdSet,
  queries,
  upvotedQueryIdSet,
  currentUser,
  initialOpenReview = false,
  initialOpenQuery = false,
  onClose,
  onToggleSave,
  onToggleAttend,
  onAddReview,
  onToggleHelpfulReview,
  onAddQuery,
  onAddQueryReply,
  onToggleUpvoteQuery,
  onEdit,
  onDelete,
}: ListingDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [reviewFormOpen, setReviewFormOpen] = useState(initialOpenReview);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState(currentUser?.name ?? '');
  const [reviewRole, setReviewRole] = useState(currentUser?.major ?? '');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const reviewSectionRef = useRef<HTMLDivElement | null>(null);

  const [queryFormOpen, setQueryFormOpen] = useState(initialOpenQuery);
  const [queryCategory, setQueryCategory] = useState<QueryCategory>('Schedule & Venue');
  const [queryAuthorName, setQueryAuthorName] = useState(currentUser?.name ?? '');
  const [queryAuthorRole, setQueryAuthorRole] = useState(currentUser?.major ?? '');
  const [queryQuestion, setQueryQuestion] = useState('');
  const [queryError, setQueryError] = useState('');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState(currentUser?.name ?? '');
  const [replyBody, setReplyBody] = useState('');
  const [replyAsOrganizer, setReplyAsOrganizer] = useState(false);
  const [replyError, setReplyError] = useState('');
  const querySectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setCopied(false);
    setImgFailed(false);
    setReviewFormOpen(initialOpenReview);
    setReviewRating(5);
    setReviewName(currentUser?.name ?? '');
    setReviewRole(currentUser?.major ?? '');
    setReviewComment('');
    setReviewError('');
    setQueryFormOpen(initialOpenQuery);
    setQueryCategory('Schedule & Venue');
    setQueryAuthorName(currentUser?.name ?? '');
    setQueryAuthorRole(currentUser?.major ?? '');
    setQueryQuestion('');
    setQueryError('');
    setReplyOpenId(null);
    setReplyAuthor(currentUser?.name ?? '');
    setReplyBody('');
    setReplyAsOrganizer(false);
    setReplyError('');
  }, [
    listing?.id,
    initialOpenReview,
    initialOpenQuery,
    currentUser?.name,
    currentUser?.major,
  ]);

  useEffect(() => {
    if (listing && initialOpenReview && reviewSectionRef.current) {
      reviewSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (listing && initialOpenQuery && querySectionRef.current) {
      querySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [listing, initialOpenReview, initialOpenQuery]);

  useEffect(() => {
    if (!listing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [listing, onClose]);

  if (!listing) return null;

  const photo = getListingCampusPhoto(listing);
  const relative = getRelativeDateInfo(listing.date);
  const formattedDate = formatDisplayDate(listing.date);
  const hasValidLink = Boolean(listing.link && isSafeHttpUrl(listing.link));
  const trackAttendance = isAttendanceEnabled(listing);
  const atCap = isAtCapacity(listing);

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
        : 'text-slate-500';

  const listingReviews = reviews.filter((r) => r.listingId === listing.id);
  const listingQueries = queries.filter((q) => q.listingId === listing.id);
  const avgRating =
    listingReviews.length > 0
      ? Math.round(
          (listingReviews.reduce((sum, r) => sum + r.rating, 0) /
            listingReviews.length) *
            10,
        ) / 10
      : 0;

  const handleOpenReviewForm = () => {
    setReviewFormOpen(true);
    setReviewError('');
    window.setTimeout(() => {
      reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleOpenQueryForm = () => {
    setQueryFormOpen(true);
    setQueryError('');
    window.setTimeout(() => {
      querySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleReviewSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = (reviewName || currentUser?.name || '').trim();
    const cleanRole = (reviewRole || currentUser?.major || 'Campus Student').trim();
    const cleanComment = reviewComment.trim();

    if (!cleanName) {
      setReviewError('Please enter your name.');
      return;
    }
    if (cleanComment.length < 8) {
      setReviewError('Please share at least 8 characters of feedback.');
      return;
    }

    onAddReview({
      listingId: listing.id,
      listingTitle: listing.title,
      reviewerName: cleanName,
      reviewerRole: cleanRole,
      rating: reviewRating,
      comment: cleanComment,
    });

    setReviewComment('');
    setReviewRating(5);
    setReviewError('');
    setReviewFormOpen(false);
  };

  const handleQuerySubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = (queryAuthorName || currentUser?.name || '').trim();
    const cleanRole = (queryAuthorRole || currentUser?.major || 'Campus Student').trim();
    const cleanQuestion = queryQuestion.trim();

    if (!cleanName) {
      setQueryError('Please enter your name.');
      return;
    }
    if (cleanQuestion.length < 8) {
      setQueryError('Please enter a question of at least 8 characters.');
      return;
    }

    onAddQuery({
      listingId: listing.id,
      listingTitle: listing.title,
      category: queryCategory,
      authorName: cleanName,
      authorRole: cleanRole,
      question: cleanQuestion,
    });

    setQueryQuestion('');
    setQueryError('');
    setQueryFormOpen(false);
  };

  const handleReplySubmit = (event: FormEvent, queryId: string) => {
    event.preventDefault();
    const cleanAuthor = (replyAuthor || currentUser?.name || '').trim();
    const cleanBody = replyBody.trim();

    if (!cleanAuthor) {
      setReplyError('Please enter your name.');
      return;
    }
    if (cleanBody.length < 5) {
      setReplyError('Please enter an answer of at least 5 characters.');
      return;
    }

    onAddQueryReply(queryId, {
      authorName: cleanAuthor,
      authorRole: replyAsOrganizer
        ? 'Event Organizer'
        : currentUser?.major || 'Campus Student',
      isOrganizer: replyAsOrganizer,
      body: cleanBody,
    });

    setReplyBody('');
    setReplyError('');
    setReplyOpenId(null);
  };

  const handleCopySummary = async () => {
    const lines = [
      `${listing.title} (${TYPE_LABELS[listing.type]} · ${listing.category})`,
      `When: ${formattedDate}`,
      listing.location ? `Where: ${listing.location}` : '',
      `Organizer: ${listing.organizer}`,
      hasValidLink ? `Link: ${listing.link}` : '',
    ].filter(Boolean);

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(lines.join('\n'));
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Top type accent line + Campus Photo Header */}
        <div className={`h-1.5 w-full shrink-0 ${TYPE_TOP_ACCENT[listing.type]}`} aria-hidden="true" />
        {!imgFailed && (
          <div className="relative h-40 sm:h-44 w-full bg-slate-100 shrink-0 overflow-hidden">
            <img
              src={photo.src}
              alt={photo.alt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/35 to-transparent"
            />
          </div>
        )}

        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">
                {TYPE_LABELS[listing.type]}
              </span>
              <span aria-hidden="true">·</span>
              <span>{listing.category}</span>
              <span aria-hidden="true">·</span>
              <span className={`tabular-nums ${relativeClass}`}>
                {relative.label}
              </span>
            </div>

            <h2
              id="detail-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance"
            >
              {listing.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close listing details"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto space-y-6">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Overview</h3>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Date &amp; Time</span>
              </dt>
              <dd className="text-slate-900 font-medium tabular-nums">
                {formattedDate}
              </dd>
            </div>

            {listing.type === 'event' && (
              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  <span>Last Date to Participate</span>
                </dt>
                <dd className="text-slate-900 font-medium tabular-nums">
                  {formatDisplayDate(getEventLastDate(listing))}
                </dd>
              </div>
            )}

            <div className="space-y-1">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Building2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Organizer</span>
              </dt>
              <dd className="text-slate-900 font-medium">{listing.organizer}</dd>
            </div>

            {listing.location && (
              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Location</span>
                </dt>
                <dd className="text-slate-900">{listing.location}</dd>
              </div>
            )}

            {trackAttendance && (
              <div className="space-y-1.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Users className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Attendance</span>
                </dt>
                <dd className="space-y-1.5">
                  <span className="text-slate-900 font-medium tabular-nums block">
                    {formatAttendanceMetric(listing)}{' '}
                    {listing.capacity !== null ? 'registered' : 'attending'}
                  </span>
                  {capacityRatio !== null && (
                    <div
                      className="w-full max-w-[200px] h-1.5 bg-slate-100 rounded-full overflow-hidden"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full w-full origin-left rounded-full transition-transform duration-200 ease-out ${progressColor}`}
                        style={{ transform: `scaleX(${capacityRatio})` }}
                      />
                    </div>
                  )}
                </dd>
              </div>
            )}

            {hasValidLink && (
              <div className="space-y-1 sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">
                  {listing.type === 'opportunity'
                    ? 'Application Link'
                    : listing.type === 'deadline'
                      ? 'Portal Link'
                      : 'Event Link'}
                </dt>
                <dd>
                  <a
                    href={listing.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline break-all"
                  >
                    <span>{listing.link}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </dd>
              </div>
            )}
          </dl>

          {/* Campus Student Utilities Row */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadListingIcs(listing)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              <span>Add to Calendar (.ics)</span>
            </button>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span className="text-emerald-800">Copied details</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  <span>Copy details</span>
                </>
              )}
            </button>
          </div>

          {/* Embedded Student Reviews & Ratings Section */}
          <div
            ref={reviewSectionRef}
            className="pt-4 border-t border-slate-200 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Student Reviews
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {listingReviews.length > 0
                    ? `${avgRating.toFixed(1)} avg · ${listingReviews.length} ${
                        listingReviews.length === 1 ? 'review' : 'reviews'
                      }`
                    : 'No reviews yet'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setReviewFormOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{reviewFormOpen ? 'Hide review form' : 'Write a review'}</span>
              </button>
            </div>

            {reviewFormOpen && (
              <form
                onSubmit={handleReviewSubmit}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                {reviewError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {reviewError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-700">Your Rating</span>
                  <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Listing star rating">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={reviewRating === value}
                        aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                        onClick={() => setReviewRating(value)}
                        className="p-0.5 rounded cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            value <= reviewRating
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Reviewer name"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                  />
                  <input
                    type="text"
                    value={reviewRole}
                    onChange={(e) => setReviewRole(e.target.value)}
                    placeholder="Major or year (optional)"
                    aria-label="Reviewer major or year"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <textarea
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share tips or feedback about this listing..."
                  aria-label="Review comment"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 resize-y"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Submit Review
                  </button>
                </div>
              </form>
            )}

            {listingReviews.length > 0 && (
              <div className="space-y-2.5">
                {listingReviews.map((review) => {
                  const isHelpful = helpfulReviewIdSet.has(review.id);
                  return (
                    <div
                      key={review.id}
                      className="border border-slate-200 rounded-lg p-3.5 space-y-2 bg-white"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-slate-900 truncate">
                            {review.reviewerName}
                          </span>
                          {review.reviewerRole && (
                            <span className="text-slate-500 truncate">
                              · {review.reviewerRole}
                            </span>
                          )}
                        </div>
                        <div className="inline-flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((starIndex) => (
                            <Star
                              key={starIndex}
                              className={`w-3.5 h-3.5 ${
                                starIndex <= review.rating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-slate-200'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {review.comment}
                      </p>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onToggleHelpfulReview(review.id)}
                          aria-pressed={isHelpful}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors tabular-nums cursor-pointer ${
                            isHelpful
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                          <span>Helpful ({review.helpfulCount})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Embedded Event & Listing Queries (Q&A) Section */}
          <div
            ref={querySectionRef}
            className="pt-4 border-t border-slate-200 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestion
                  className="w-4 h-4 text-blue-700"
                  aria-hidden="true"
                />
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Event Queries &amp; Q&amp;A
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {listingQueries.length > 0
                    ? `${listingQueries.length} ${
                        listingQueries.length === 1 ? 'question' : 'questions'
                      }`
                    : 'No questions yet'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setQueryFormOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <MessageCircleQuestion className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{queryFormOpen ? 'Hide query form' : 'Ask a question'}</span>
              </button>
            </div>

            {queryFormOpen && (
              <form
                onSubmit={handleQuerySubmit}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                {queryError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {queryError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={queryCategory}
                    onChange={(e) => setQueryCategory(e.target.value as QueryCategory)}
                    aria-label="Query topic"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 cursor-pointer"
                  >
                    {QUERY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={queryAuthorName}
                    onChange={(e) => setQueryAuthorName(e.target.value)}
                    placeholder="Your name"
                    aria-label="Question author name"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                  />
                  <input
                    type="text"
                    value={queryAuthorRole}
                    onChange={(e) => setQueryAuthorRole(e.target.value)}
                    placeholder="Major or year (optional)"
                    aria-label="Question author major or year"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <textarea
                  rows={2}
                  value={queryQuestion}
                  onChange={(e) => setQueryQuestion(e.target.value)}
                  placeholder="Ask about schedule, venue, materials, eligibility, or accessibility..."
                  aria-label="Event question"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 resize-y"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setQueryFormOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Post Query
                  </button>
                </div>
              </form>
            )}

            {listingQueries.length > 0 && (
              <div className="space-y-3">
                {listingQueries.map((query) => {
                  const isUpvoted = upvotedQueryIdSet.has(query.id);
                  const isReplying = replyOpenId === query.id;
                  return (
                    <div
                      key={query.id}
                      className="border border-slate-200 rounded-lg p-3.5 space-y-2.5 bg-white"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">
                          <span className="font-semibold text-slate-900">
                            {query.authorName}
                          </span>
                          {' · '}
                          <span>{query.category}</span>
                        </span>
                        <span
                          className={`font-semibold ${
                            query.replies.length > 0
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {query.replies.length > 0 ? 'Answered' : 'Needs Answer'}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm font-medium text-slate-900 leading-relaxed">
                        {query.question}
                      </p>

                      {query.replies.length > 0 && (
                        <div className="space-y-2 pl-3 border-l-2 border-slate-200">
                          {query.replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="bg-slate-50 rounded-md p-2.5 text-xs space-y-1"
                            >
                              <div className="flex flex-wrap items-center gap-x-2 text-slate-600">
                                <span className="font-semibold text-slate-900">
                                  {reply.authorName}
                                </span>
                                {reply.isOrganizer && (
                                  <span className="font-semibold text-blue-700">
                                    · Organizer
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-700 leading-relaxed">{reply.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {isReplying && (
                        <form
                          onSubmit={(e) => handleReplySubmit(e, query.id)}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2"
                        >
                          {replyError && (
                            <p role="alert" className="text-xs font-medium text-red-700">
                              {replyError}
                            </p>
                          )}
                          <input
                            type="text"
                            value={replyAuthor}
                            onChange={(e) => setReplyAuthor(e.target.value)}
                            placeholder="Your name"
                            aria-label="Answer author name"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                          />
                          <textarea
                            rows={2}
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder="Write an answer..."
                            aria-label="Answer body"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-700 resize-y"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={replyAsOrganizer}
                                onChange={(e) => setReplyAsOrganizer(e.target.checked)}
                                className="rounded border-slate-300 text-blue-700"
                              />
                              <span>Organizer response</span>
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReplyOpenId(null)}
                                className="px-2.5 py-1 text-[11px] font-medium text-slate-600 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-blue-700 hover:bg-blue-800 rounded cursor-pointer"
                              >
                                <Send className="w-3 h-3" aria-hidden="true" />
                                <span>Answer</span>
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onToggleUpvoteQuery(query.id)}
                          aria-pressed={isUpvoted}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors tabular-nums cursor-pointer ${
                            isUpvoted
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                          <span>Same question ({query.upvoteCount})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setReplyError('');
                            setReplyOpenId((prev) => (prev === query.id ? null : query.id));
                          }}
                          className="text-[11px] font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                        >
                          {isReplying ? 'Close reply' : 'Answer'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {trackAttendance && (
              <button
                type="button"
                onClick={() => onToggleAttend(listing.id)}
                disabled={!isAttending && atCap}
                aria-pressed={isAttending}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isAttending
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100'
                }`}
              >
                {isAttending ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Users className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {isAttending ? 'Participating' : atCap ? 'Full' : 'Participate'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(listing.id)}
              aria-pressed={isSaved}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer ${
                isSaved
                  ? 'bg-blue-700 text-white hover:bg-blue-800'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved' : 'Save Item'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenReviewForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer tabular-nums"
            >
              <Star className="w-4 h-4 text-amber-600 fill-amber-500" aria-hidden="true" />
              <span>
                {listingReviews.length > 0 ? `Review (${listingReviews.length})` : 'Review'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenQueryForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-800 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer tabular-nums"
            >
              <MessageCircleQuestion className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>
                {listingQueries.length > 0 ? `Queries (${listingQueries.length})` : 'Ask Query'}
              </span>
            </button>

            {hasValidLink && (
              <a
                href={listing.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <span>
                  {listing.type === 'opportunity' ? 'Apply' : 'Open Link'}
                </span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(listing)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                <span className="text-xs font-medium text-red-800">
                  Delete listing?
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(listing)}
                  className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
