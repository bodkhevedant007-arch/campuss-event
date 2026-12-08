import {
  ArrowUpRight,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Search,
  Star,
  ThumbsUp,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState, type FormEvent } from 'react';
import type { CampusReview, Listing, StudentUser } from '../types/campus';

interface ReviewsViewProps {
  reviews: CampusReview[];
  listings: Listing[];
  currentUser: StudentUser | null;
  helpfulReviewIdSet: Set<string>;
  onAddReview: (input: {
    listingId: string | null;
    listingTitle: string;
    reviewerName: string;
    reviewerRole: string;
    rating: number;
    comment: string;
  }) => void;
  onDeleteReview: (id: string) => void;
  onToggleHelpful: (id: string) => void;
  onSelectListing: (listing: Listing) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

type RatingFilter = 'all' | '5' | '4plus' | '3under';

function formatReviewDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function ReviewsView({
  reviews,
  listings,
  currentUser,
  helpfulReviewIdSet,
  onAddReview,
  onDeleteReview,
  onToggleHelpful,
  onSelectListing,
  onOpenLogin,
  onLogout,
}: ReviewsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [reviewerName, setReviewerName] = useState<string>(currentUser?.name ?? '');
  const [reviewerRole, setReviewerRole] = useState<string>(currentUser?.major ?? '');
  const [comment, setComment] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const listingMap = useMemo(
    () => new Map(listings.map((item) => [item.id, item])),
    [listings],
  );

  const sortedListingsForSelect = useMemo(
    () => [...listings].sort((a, b) => a.title.localeCompare(b.title)),
    [listings],
  );

  const stats = useMemo(() => {
    if (reviews.length === 0) return { avg: 0, count: 0 };
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      avg: Math.round((sum / reviews.length) * 10) / 10,
      count: reviews.length,
    };
  }, [reviews]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      if (ratingFilter === '5' && review.rating !== 5) return false;
      if (ratingFilter === '4plus' && review.rating < 4) return false;
      if (ratingFilter === '3under' && review.rating > 3) return false;

      if (!normalizedQuery) return true;
      return [
        review.listingTitle,
        review.reviewerName,
        review.reviewerRole,
        review.comment,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [reviews, ratingFilter, normalizedQuery]);

  const openComposer = () => {
    setFormError('');
    if (!reviewerName && currentUser?.name) {
      setReviewerName(currentUser.name);
    }
    if (!reviewerRole && currentUser?.major) {
      setReviewerRole(currentUser.major);
    }
    setComposerOpen((prev) => !prev);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = (reviewerName || currentUser?.name || '').trim();
    const cleanRole = (reviewerRole || currentUser?.major || 'Campus Student').trim();
    const cleanComment = comment.trim();

    if (!cleanName) {
      setFormError('Please enter your name or sign in as a student.');
      return;
    }
    if (cleanComment.length < 8) {
      setFormError('Please write at least 8 characters sharing your campus feedback.');
      return;
    }

    const linkedListing = selectedListingId ? listingMap.get(selectedListingId) : null;

    onAddReview({
      listingId: linkedListing ? linkedListing.id : null,
      listingTitle: linkedListing ? linkedListing.title : 'General Campus Experience',
      reviewerName: cleanName,
      reviewerRole: cleanRole,
      rating,
      comment: cleanComment,
    });

    setComment('');
    setRating(5);
    setSelectedListingId('');
    setFormError('');
    setComposerOpen(false);
  };

  const displayStarValue = hoveredRating ?? rating;

  return (
    <div className="space-y-6">
      {/* Header Banner Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
        />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl border bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200 shrink-0"
              aria-hidden="true"
            >
              <Star className="w-5 h-5 text-amber-600 fill-amber-500" />
            </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Campus Reviews
              </h1>
              <span className="text-sm text-slate-600 tabular-nums">
                {stats.count > 0
                  ? `${stats.avg.toFixed(1)} avg · ${stats.count} ${
                      stats.count === 1 ? 'review' : 'reviews'
                    }`
                  : 'No reviews yet'}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Read student feedback on campus events, workshops, and roles, or share your own experience.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {currentUser ? (
            <div className="inline-flex items-center gap-2 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
              <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span className="font-medium text-slate-900 whitespace-nowrap">
                {currentUser.name}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200/80 hover:bg-blue-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Log in</span>
            </button>
          )}

          <button
            type="button"
            onClick={openComposer}
            aria-expanded={composerOpen}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-xs"
          >
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
            <span>{composerOpen ? 'Close Form' : 'Write a Review'}</span>
          </button>
        </div>
        </div>
      </div>

      {/* Animated Review Composer */}
      <AnimatePresence>
        {composerOpen && (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Share a Campus Review
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close review form"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="review-listing-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Campus Event, Deadline, or Opportunity
                </label>
                <select
                  id="review-listing-select"
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 cursor-pointer"
                >
                  <option value="">General Campus Experience</option>
                  {sortedListingsForSelect.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700">
                  Rating
                </span>
                <div
                  className="inline-flex items-center gap-1 pt-1"
                  role="radiogroup"
                  aria-label="Star rating"
                >
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= displayStarValue;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                        onMouseEnter={() => setHoveredRating(value)}
                        onMouseLeave={() => setHoveredRating(null)}
                        onClick={() => setRating(value)}
                        className="p-1 rounded-md hover:bg-amber-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            active
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-medium text-slate-600 tabular-nums">
                    {displayStarValue}/5
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="review-author-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Your Name
                </label>
                <input
                  id="review-author-name"
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g., Alex Rivera"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="review-author-role"
                  className="block text-xs font-medium text-slate-700"
                >
                  Year / Department (optional)
                </label>
                <input
                  id="review-author-role"
                  type="text"
                  value={reviewerRole}
                  onChange={(e) => setReviewerRole(e.target.value)}
                  placeholder="e.g., Junior · Computer Science"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="review-comment-input"
                className="block text-xs font-medium text-slate-700"
              >
                Your Review
              </label>
              <textarea
                id="review-comment-input"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share helpful tips, highlights, or feedback for fellow students..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 resize-y"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Publish Review
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Search & Rating Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-lg">
          <label htmlFor="reviews-search" className="sr-only">
            Search campus reviews
          </label>
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="reviews-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reviews by event, reviewer, or keyword..."
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear review search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter reviews by rating"
        >
          {(
            [
              { id: 'all', label: 'All Ratings' },
              { id: '5', label: '5 Stars' },
              { id: '4plus', label: '4+ Stars' },
              { id: '3under', label: '3 Stars & Under' },
            ] as const
          ).map((opt) => {
            const active = ratingFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRatingFilter(opt.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {reviews.length === 0 ? 'No campus reviews yet' : 'No matching reviews'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {reviews.length === 0
              ? 'Be the first student to review a campus event, workshop, or career opportunity.'
              : 'Try adjusting your search term or star rating filter.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {(searchQuery || ratingFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRatingFilter('all');
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={openComposer}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Write a Review
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <AnimatePresence initial={false}>
            {filteredReviews.map((review, index) => {
              const linkedListing = review.listingId
                ? listingMap.get(review.listingId) ?? null
                : null;
              const isHelpful = helpfulReviewIdSet.has(review.id);
              const isConfirmingDelete = confirmDeleteId === review.id;

              return (
                <motion.article
                  key={review.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{
                    duration: 0.18,
                    delay: Math.min(index, 6) * 0.025,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="bg-white border border-slate-200 hover:border-amber-300 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs transition-colors"
                >
                  <div
                    aria-hidden="true"
                    className="h-0.5 w-full bg-gradient-to-r from-amber-400 to-orange-400"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    {/* Unboxed star rating + date */}
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className="inline-flex items-center gap-1"
                        aria-label={`Rated ${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((starIndex) => (
                          <Star
                            key={starIndex}
                            className={`w-4 h-4 ${
                              starIndex <= review.rating
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-200'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold text-slate-700 tabular-nums">
                          {review.rating}.0
                        </span>
                      </div>

                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatReviewDate(review.createdAt)}
                      </span>
                    </div>

                    {/* Linked listing or topic */}
                    <div>
                      {linkedListing ? (
                        <button
                          type="button"
                          onClick={() => onSelectListing(linkedListing)}
                          className="inline-flex items-center gap-1 text-left font-display text-base font-semibold text-slate-900 hover:text-blue-700 transition-colors cursor-pointer"
                        >
                          <span>{review.listingTitle}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                        </button>
                      ) : (
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {review.listingTitle}
                        </h3>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {review.comment}
                    </p>
                  </div>

                  {/* Footer: Reviewer attribution + Helpful + Delete */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 text-slate-600">
                      <span className="font-semibold text-slate-900">
                        {review.reviewerName}
                      </span>
                      {review.reviewerRole && (
                        <>
                          <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
                          <span>{review.reviewerRole}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleHelpful(review.id)}
                        aria-pressed={isHelpful}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                          isHelpful
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Helpful ({review.helpfulCount})</span>
                      </button>

                      {!isConfirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(review.id)}
                          aria-label={`Delete review by ${review.reviewerName}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReview(review.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
