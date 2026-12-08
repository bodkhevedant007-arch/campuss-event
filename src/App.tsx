import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { ListingDetailModal } from './components/ListingDetailModal';
import { ListingGridView } from './components/ListingGridView';
import { LoginModal } from './components/LoginModal';
import { Navbar } from './components/Navbar';
import { OrganizerFormModal } from './components/OrganizerFormModal';
import { QueriesView } from './components/QueriesView';
import { ReviewsView } from './components/ReviewsView';
import type {
  ActiveSection,
  CampusNotice,
  CampusQuery,
  CampusReview,
  FeedbackMessage,
  Listing,
  ListingFormValues,
  ListingType,
  QueryCategory,
  QueryReply,
  StudentUser,
  ViewMode,
} from './types/campus';
import { combineDateAndTime } from './utils/dateUtils';
import {
  loadAttendingIds,
  loadListings,
  loadNotices,
  loadQueries,
  loadReviews,
  loadSavedIds,
  loadStudentUser,
  resetStorageToSeed,
  saveAttendingIds,
  saveListings,
  saveNotices,
  saveQueries,
  saveReviews,
  saveSavedIds,
  saveStudentUser,
} from './utils/storage';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [initialState] = useState(() => {
    const { listings: loadedListings, recoveredFromError } = loadListings();
    const validIds = new Set(loadedListings.map((item) => item.id));
    const loadedSaved = loadSavedIds(validIds);
    const loadedAttending = loadAttendingIds(validIds);
    const loadedNotices = loadNotices();
    const loadedReviews = loadReviews();
    const loadedQueries = loadQueries();
    const loadedUser = loadStudentUser();
    return {
      loadedListings,
      loadedSaved,
      loadedAttending,
      loadedNotices,
      loadedReviews,
      loadedQueries,
      loadedUser,
      recoveredFromError,
    };
  });

  const [now, setNow] = useState<Date>(() => new Date());
  const [currentUser, setCurrentUser] = useState<StudentUser | null>(
    initialState.loadedUser,
  );
  const [listings, setListings] = useState<Listing[]>(initialState.loadedListings);
  const [notices, setNotices] = useState<CampusNotice[]>(initialState.loadedNotices);
  const [reviews, setReviews] = useState<CampusReview[]>(initialState.loadedReviews);
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>([]);
  const [queries, setQueries] = useState<CampusQuery[]>(initialState.loadedQueries);
  const [upvotedQueryIds, setUpvotedQueryIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(initialState.loadedSaved);
  const [attendingIds, setAttendingIds] = useState<string[]>(
    initialState.loadedAttending,
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [searchQuery, setSearchQuery] = useState('');

  const [detailListingId, setDetailListingId] = useState<string | null>(null);
  const [detailInitialReviewOpen, setDetailInitialReviewOpen] = useState(false);
  const [detailInitialQueryOpen, setDetailInitialQueryOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [defaultCreateType, setDefaultCreateType] = useState<ListingType>('event');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingParticipateId, setPendingParticipateId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<FeedbackMessage | null>(() =>
    initialState.recoveredFromError
      ? {
          id: Date.now(),
          variant: 'error',
          text: 'Stored data was incomplete or invalid and has been safely restored.',
        }
      : null,
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const showFeedback = (variant: 'success' | 'error', text: string) => {
    setFeedback({ id: Date.now(), variant, text });
  };

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback((current) => (current?.id === feedback.id ? null : current));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);
  const attendingIdSet = useMemo(() => new Set(attendingIds), [attendingIds]);
  const helpfulReviewIdSet = useMemo(() => new Set(helpfulReviewIds), [helpfulReviewIds]);
  const upvotedQueryIdSet = useMemo(() => new Set(upvotedQueryIds), [upvotedQueryIds]);

  const reviewStatsMap = useMemo(() => {
    const grouped = new Map<string, { sum: number; count: number }>();
    for (const review of reviews) {
      if (!review.listingId) continue;
      const existing = grouped.get(review.listingId) ?? { sum: 0, count: 0 };
      existing.sum += review.rating;
      existing.count += 1;
      grouped.set(review.listingId, existing);
    }
    const result = new Map<string, { count: number; avg: number }>();
    for (const [id, entry] of grouped.entries()) {
      result.set(id, {
        count: entry.count,
        avg: Math.round((entry.sum / entry.count) * 10) / 10,
      });
    }
    return result;
  }, [reviews]);

  const queryCountMap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const query of queries) {
      if (!query.listingId) continue;
      counts.set(query.listingId, (counts.get(query.listingId) ?? 0) + 1);
    }
    return counts;
  }, [queries]);

  const detailListing = useMemo(
    () => listings.find((item) => item.id === detailListingId) ?? null,
    [listings, detailListingId],
  );

  const pendingParticipateListing = useMemo(
    () => listings.find((item) => item.id === pendingParticipateId) ?? null,
    [listings, pendingParticipateId],
  );

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    setSearchQuery('');
  };

  const handleToggleSave = (id: string) => {
    const isCurrentlySaved = savedIdSet.has(id);
    const nextSaved = isCurrentlySaved
      ? savedIds.filter((savedId) => savedId !== id)
      : [...savedIds, id];

    setSavedIds(nextSaved);
    const persisted = saveSavedIds(nextSaved);
    if (!persisted) {
      showFeedback(
        'error',
        'Could not update browser storage. Changes apply to this session only.',
      );
      return;
    }

    showFeedback(
      'success',
      isCurrentlySaved ? 'Removed from Saved items.' : 'Saved to your bookmarks.',
    );
  };

  const applyParticipationToggle = (id: string, actorName: string, forceJoin = false) => {
    const target = listings.find((item) => item.id === id);
    if (!target) return;

    const isCurrentlyAttending = attendingIdSet.has(id);
    if (forceJoin && isCurrentlyAttending) {
      showFeedback(
        'success',
        `Signed in as ${actorName}. Already participating in "${target.title}".`,
      );
      return;
    }

    if (
      !isCurrentlyAttending &&
      target.capacity !== null &&
      target.attendanceCount >= target.capacity
    ) {
      showFeedback('error', `"${target.title}" has reached maximum capacity.`);
      return;
    }

    const nextAttending = isCurrentlyAttending
      ? attendingIds.filter((entry) => entry !== id)
      : [...attendingIds, id];

    const delta = isCurrentlyAttending ? -1 : 1;
    const nextListings = listings.map((item) =>
      item.id === id
        ? {
            ...item,
            attendanceCount: Math.max(0, item.attendanceCount + delta),
            updatedAt: new Date().toISOString(),
          }
        : item,
    );

    setAttendingIds(nextAttending);
    setListings(nextListings);

    const okListings = saveListings(nextListings);
    const okAttending = saveAttendingIds(nextAttending);
    if (!okListings || !okAttending) {
      showFeedback(
        'error',
        'Participation updated in view, but browser storage could not be saved.',
      );
      return;
    }

    if (forceJoin) {
      showFeedback(
        'success',
        `Signed in as ${actorName} and participating in "${target.title}".`,
      );
      return;
    }

    showFeedback(
      'success',
      isCurrentlyAttending
        ? `Removed participation for "${target.title}".`
        : `${actorName} is now participating in "${target.title}".`,
    );
  };

  const handleToggleAttend = (id: string) => {
    const target = listings.find((item) => item.id === id);
    if (!target) return;

    const isCurrentlyAttending = attendingIdSet.has(id);
    if (
      !isCurrentlyAttending &&
      target.capacity !== null &&
      target.attendanceCount >= target.capacity
    ) {
      showFeedback('error', `"${target.title}" has reached maximum capacity.`);
      return;
    }

    if (!currentUser) {
      setPendingParticipateId(id);
      setLoginModalOpen(true);
      return;
    }

    applyParticipationToggle(id, currentUser.name, false);
  };

  const handleOpenLogin = () => {
    setPendingParticipateId(null);
    setLoginModalOpen(true);
  };

  const handleLogin = (user: StudentUser) => {
    setCurrentUser(user);
    saveStudentUser(user);
    setLoginModalOpen(false);

    if (pendingParticipateId) {
      const targetId = pendingParticipateId;
      setPendingParticipateId(null);
      applyParticipationToggle(targetId, user.name, true);
      return;
    }

    showFeedback('success', `Signed in as ${user.name}.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    saveStudentUser(null);
    showFeedback('success', 'Signed out of Campus Hub.');
  };

  const handleClearAllSaved = () => {
    setSavedIds([]);
    saveSavedIds([]);
    showFeedback('success', 'Cleared all saved bookmarks.');
  };

  const handleOpenCreate = (preferredType?: ListingType) => {
    const fallbackType: ListingType =
      preferredType ??
      (activeSection === 'deadlines'
        ? 'deadline'
        : activeSection === 'opportunities'
          ? 'opportunity'
          : 'event');
    setEditingListing(null);
    setDefaultCreateType(fallbackType);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (listing: Listing) => {
    setDetailListingId(null);
    setEditingListing(listing);
    setDefaultCreateType(listing.type);
    setFormModalOpen(true);
  };

  const handleFormSubmit = (values: ListingFormValues, editingId: string | null) => {
    const nowIso = new Date().toISOString();
    const formattedDate = combineDateAndTime(values.date, values.time);
    const parsedAttendance =
      values.attendanceCount.trim() === ''
        ? 0
        : Math.max(0, Number.parseInt(values.attendanceCount.trim(), 10));
    const parsedCapacity =
      values.capacity.trim() === ''
        ? null
        : Math.max(1, Number.parseInt(values.capacity.trim(), 10));

    const formattedLastDate =
      values.type === 'event' && values.lastDate.trim()
        ? combineDateAndTime(values.lastDate.trim(), '23:59')
        : undefined;

    if (editingId) {
      const nextListings = listings.map((item) =>
        item.id === editingId
          ? {
              ...item,
              type: values.type,
              title: values.title.trim(),
              description: values.description.trim(),
              date: formattedDate,
              lastDate: formattedLastDate,
              category: values.category.trim(),
              location: values.location.trim(),
              link: values.link.trim(),
              organizer: values.organizer.trim(),
              attendanceCount: parsedAttendance,
              capacity: parsedCapacity,
              updatedAt: nowIso,
            }
          : item,
      );

      setListings(nextListings);
      const ok = saveListings(nextListings);
      setFormModalOpen(false);
      setEditingListing(null);

      showFeedback(
        ok ? 'success' : 'error',
        ok
          ? `Updated "${values.title.trim()}".`
          : 'Listing updated in view, but browser storage could not be saved.',
      );
      return;
    }

    const newListing: Listing = {
      id: generateId('listing'),
      type: values.type,
      title: values.title.trim(),
      description: values.description.trim(),
      date: formattedDate,
      ...(formattedLastDate ? { lastDate: formattedLastDate } : {}),
      category: values.category.trim(),
      location: values.location.trim(),
      link: values.link.trim(),
      organizer: values.organizer.trim(),
      attendanceCount: parsedAttendance,
      capacity: parsedCapacity,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const nextListings = [newListing, ...listings];
    setListings(nextListings);
    const ok = saveListings(nextListings);
    setFormModalOpen(false);

    showFeedback(
      ok ? 'success' : 'error',
      ok
        ? `Published "${newListing.title}".`
        : 'Listing added in view, but browser storage could not be saved.',
    );
  };

  const handleDeleteListing = (listing: Listing) => {
    const nextListings = listings.filter((item) => item.id !== listing.id);
    const nextSaved = savedIds.filter((id) => id !== listing.id);
    const nextAttending = attendingIds.filter((id) => id !== listing.id);

    setListings(nextListings);
    setSavedIds(nextSaved);
    setAttendingIds(nextAttending);
    setDetailListingId(null);

    const okListings = saveListings(nextListings);
    saveSavedIds(nextSaved);
    saveAttendingIds(nextAttending);

    showFeedback(
      okListings ? 'success' : 'error',
      okListings
        ? `Deleted "${listing.title}".`
        : 'Listing removed from view, but browser storage could not be updated.',
    );
  };

  const handleAddNotice = (noticeInput: Omit<CampusNotice, 'id' | 'createdAt'>) => {
    const created: CampusNotice = {
      ...noticeInput,
      id: generateId('notice'),
      createdAt: new Date().toISOString(),
    };
    const nextNotices = [created, ...notices];
    setNotices(nextNotices);
    const ok = saveNotices(nextNotices);
    showFeedback(
      ok ? 'success' : 'error',
      ok
        ? `Posted notice "${created.title}".`
        : 'Notice added in view, but browser storage could not be saved.',
    );
  };

  const handleDeleteNotice = (id: string) => {
    const nextNotices = notices.filter((n) => n.id !== id);
    setNotices(nextNotices);
    saveNotices(nextNotices);
    showFeedback('success', 'Removed campus notice.');
  };

  const handleSelectListing = (listing: Listing) => {
    setDetailInitialReviewOpen(false);
    setDetailInitialQueryOpen(false);
    setDetailListingId(listing.id);
  };

  const handleReviewListing = (listing: Listing) => {
    setDetailInitialQueryOpen(false);
    setDetailInitialReviewOpen(true);
    setDetailListingId(listing.id);
  };

  const handleQueryListing = (listing: Listing) => {
    setDetailInitialReviewOpen(false);
    setDetailInitialQueryOpen(true);
    setDetailListingId(listing.id);
  };

  const handleAddReview = (input: {
    listingId: string | null;
    listingTitle: string;
    reviewerName: string;
    reviewerRole: string;
    rating: number;
    comment: string;
  }) => {
    const newReview: CampusReview = {
      id: generateId('review'),
      listingId: input.listingId,
      listingTitle: input.listingTitle,
      reviewerName: input.reviewerName,
      reviewerRole: input.reviewerRole,
      rating: input.rating,
      comment: input.comment,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    const nextReviews = [newReview, ...reviews];
    setReviews(nextReviews);
    const ok = saveReviews(nextReviews);
    showFeedback(
      ok ? 'success' : 'error',
      ok
        ? `Published review for "${input.listingTitle}".`
        : 'Review added in view, but browser storage could not be saved.',
    );
  };

  const handleDeleteReview = (id: string) => {
    const nextReviews = reviews.filter((r) => r.id !== id);
    setReviews(nextReviews);
    saveReviews(nextReviews);
    showFeedback('success', 'Removed campus review.');
  };

  const handleToggleHelpfulReview = (id: string) => {
    const alreadyHelpful = helpfulReviewIdSet.has(id);
    const nextHelpfulIds = alreadyHelpful
      ? helpfulReviewIds.filter((entry) => entry !== id)
      : [...helpfulReviewIds, id];
    const delta = alreadyHelpful ? -1 : 1;

    const nextReviews = reviews.map((review) =>
      review.id === id
        ? { ...review, helpfulCount: Math.max(0, review.helpfulCount + delta) }
        : review,
    );
    setHelpfulReviewIds(nextHelpfulIds);
    setReviews(nextReviews);
    saveReviews(nextReviews);
  };

  const handleAddQuery = (input: {
    listingId: string | null;
    listingTitle: string;
    category: QueryCategory;
    authorName: string;
    authorRole: string;
    question: string;
  }) => {
    const newQuery: CampusQuery = {
      id: generateId('query'),
      listingId: input.listingId,
      listingTitle: input.listingTitle,
      category: input.category,
      authorName: input.authorName,
      authorRole: input.authorRole,
      question: input.question,
      upvoteCount: 1,
      replies: [],
      createdAt: new Date().toISOString(),
    };
    const nextQueries = [newQuery, ...queries];
    setQueries(nextQueries);
    setUpvotedQueryIds((prev) => [...prev, newQuery.id]);
    const ok = saveQueries(nextQueries);
    showFeedback(
      ok ? 'success' : 'error',
      ok
        ? `Posted query for "${input.listingTitle}".`
        : 'Query added in view, but browser storage could not be saved.',
    );
  };

  const handleAddQueryReply = (
    queryId: string,
    replyInput: {
      authorName: string;
      authorRole: string;
      isOrganizer: boolean;
      body: string;
    },
  ) => {
    const newReply: QueryReply = {
      id: generateId('reply'),
      authorName: replyInput.authorName,
      authorRole: replyInput.authorRole,
      isOrganizer: replyInput.isOrganizer,
      body: replyInput.body,
      createdAt: new Date().toISOString(),
    };
    const nextQueries = queries.map((item) =>
      item.id === queryId
        ? { ...item, replies: [...item.replies, newReply] }
        : item,
    );
    setQueries(nextQueries);
    const ok = saveQueries(nextQueries);
    showFeedback(
      ok ? 'success' : 'error',
      ok ? 'Posted answer to event query.' : 'Answer added in view, but storage failed.',
    );
  };

  const handleDeleteQuery = (id: string) => {
    const nextQueries = queries.filter((q) => q.id !== id);
    setQueries(nextQueries);
    saveQueries(nextQueries);
    showFeedback('success', 'Removed event query.');
  };

  const handleToggleUpvoteQuery = (id: string) => {
    const alreadyUpvoted = upvotedQueryIdSet.has(id);
    const nextUpvotedIds = alreadyUpvoted
      ? upvotedQueryIds.filter((entry) => entry !== id)
      : [...upvotedQueryIds, id];
    const delta = alreadyUpvoted ? -1 : 1;

    const nextQueries = queries.map((query) =>
      query.id === id
        ? { ...query, upvoteCount: Math.max(0, query.upvoteCount + delta) }
        : query,
    );
    setUpvotedQueryIds(nextUpvotedIds);
    setQueries(nextQueries);
    saveQueries(nextQueries);
  };

  const handleResetSampleData = () => {
    const restored = resetStorageToSeed();
    setListings(restored.listings);
    setNotices(restored.notices);
    setReviews(restored.reviews);
    setQueries(restored.queries);
    setHelpfulReviewIds([]);
    setUpvotedQueryIds([]);
    setSavedIds([]);
    setAttendingIds([]);
    setDetailListingId(null);
    setDetailInitialReviewOpen(false);
    setDetailInitialQueryOpen(false);
    setSearchQuery('');
    showFeedback(
      'success',
      'Restored default sample campus listings, notices, reviews, and event queries.',
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col text-slate-900">
        <Navbar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          onOpenCreate={() => handleOpenCreate()}
          savedCount={savedIds.length}
          reviewsCount={reviews.length}
          queriesCount={queries.length}
        />

        {/* Feedback Banner */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8"
        >
          <AnimatePresence>
            {feedback && (
              <motion.div
                key={feedback.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                role={feedback.variant === 'error' ? 'alert' : 'status'}
                className={`mt-4 px-4 py-3 rounded-lg border flex items-center justify-between gap-3 text-sm shadow-xs ${
                  feedback.variant === 'error'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {feedback.variant === 'error' ? (
                    <AlertCircle
                      className="w-4 h-4 text-red-600 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-600 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-medium">{feedback.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="Dismiss message"
                  className="p-1 rounded hover:bg-black/5 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Content with smooth section transition */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeSection === 'dashboard' ? (
                <DashboardView
                  now={now}
                  currentUser={currentUser}
                  listings={listings}
                  notices={notices}
                  savedIdSet={savedIdSet}
                  attendingIdSet={attendingIdSet}
                  reviewStatsMap={reviewStatsMap}
                  queryCountMap={queryCountMap}
                  searchQuery={searchQuery}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  onSearchChange={setSearchQuery}
                  onToggleSave={handleToggleSave}
                  onToggleAttend={handleToggleAttend}
                  onReviewListing={handleReviewListing}
                  onQueryListing={handleQueryListing}
                  onSelectListing={handleSelectListing}
                  onNavigate={handleNavigate}
                  onOpenCreate={handleOpenCreate}
                  onOpenLogin={handleOpenLogin}
                  onLogout={handleLogout}
                  onAddNotice={handleAddNotice}
                  onDeleteNotice={handleDeleteNotice}
                  onResetSampleData={handleResetSampleData}
                />
              ) : activeSection === 'reviews' ? (
                <ReviewsView
                  reviews={reviews}
                  listings={listings}
                  currentUser={currentUser}
                  helpfulReviewIdSet={helpfulReviewIdSet}
                  onAddReview={handleAddReview}
                  onDeleteReview={handleDeleteReview}
                  onToggleHelpful={handleToggleHelpfulReview}
                  onSelectListing={handleSelectListing}
                  onOpenLogin={handleOpenLogin}
                  onLogout={handleLogout}
                />
              ) : activeSection === 'queries' ? (
                <QueriesView
                  queries={queries}
                  listings={listings}
                  currentUser={currentUser}
                  upvotedQueryIdSet={upvotedQueryIdSet}
                  onAddQuery={handleAddQuery}
                  onAddReply={handleAddQueryReply}
                  onDeleteQuery={handleDeleteQuery}
                  onToggleUpvote={handleToggleUpvoteQuery}
                  onSelectListing={handleSelectListing}
                  onOpenLogin={handleOpenLogin}
                  onLogout={handleLogout}
                />
              ) : (
                <ListingGridView
                  key={activeSection}
                  mode={activeSection}
                  currentUser={currentUser}
                  listings={listings}
                  savedIdSet={savedIdSet}
                  attendingIdSet={attendingIdSet}
                  reviewStatsMap={reviewStatsMap}
                  queryCountMap={queryCountMap}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onToggleSave={handleToggleSave}
                  onToggleAttend={handleToggleAttend}
                  onReviewListing={handleReviewListing}
                  onQueryListing={handleQueryListing}
                  onSelectListing={handleSelectListing}
                  onOpenCreate={handleOpenCreate}
                  onOpenLogin={handleOpenLogin}
                  onLogout={handleLogout}
                  onClearAllSaved={handleClearAllSaved}
                  onBrowseDashboard={() => handleNavigate('dashboard')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p className="font-medium text-slate-700">
              Campus Hub — Events, Academic Deadlines &amp; Career Opportunities
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => handleNavigate('events')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Events
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('deadlines')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Deadlines
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('opportunities')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Opportunities
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('saved')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Saved
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('reviews')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Reviews
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('queries')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Queries
              </button>
            </div>
          </div>
        </footer>

        {/* Modals */}
        <ListingDetailModal
          listing={detailListing}
          isSaved={detailListing ? savedIdSet.has(detailListing.id) : false}
          isAttending={detailListing ? attendingIdSet.has(detailListing.id) : false}
          reviews={reviews}
          helpfulReviewIdSet={helpfulReviewIdSet}
          queries={queries}
          upvotedQueryIdSet={upvotedQueryIdSet}
          currentUser={currentUser}
          initialOpenReview={detailInitialReviewOpen}
          initialOpenQuery={detailInitialQueryOpen}
          onClose={() => {
            setDetailListingId(null);
            setDetailInitialReviewOpen(false);
            setDetailInitialQueryOpen(false);
          }}
          onToggleSave={handleToggleSave}
          onToggleAttend={handleToggleAttend}
          onAddReview={handleAddReview}
          onToggleHelpfulReview={handleToggleHelpfulReview}
          onAddQuery={handleAddQuery}
          onAddQueryReply={handleAddQueryReply}
          onToggleUpvoteQuery={handleToggleUpvoteQuery}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteListing}
        />

        <OrganizerFormModal
          isOpen={formModalOpen}
          editingListing={editingListing}
          defaultType={defaultCreateType}
          onClose={() => {
            setFormModalOpen(false);
            setEditingListing(null);
          }}
          onSubmit={handleFormSubmit}
        />

        <LoginModal
          isOpen={loginModalOpen}
          pendingListing={pendingParticipateListing}
          onClose={() => {
            setLoginModalOpen(false);
            setPendingParticipateId(null);
          }}
          onLogin={handleLogin}
        />
      </div>
    </MotionConfig>
  );
}
