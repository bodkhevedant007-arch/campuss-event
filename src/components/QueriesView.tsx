import {
  ArrowUpRight,
  CheckCircle2,
  CornerDownRight,
  HelpCircle,
  LogIn,
  LogOut,
  MessageCircleQuestion,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState, type FormEvent } from 'react';
import { QUERY_CATEGORIES } from '../data/seedQueries';
import type {
  CampusQuery,
  Listing,
  QueryCategory,
  StudentUser,
} from '../types/campus';

interface QueriesViewProps {
  queries: CampusQuery[];
  listings: Listing[];
  currentUser: StudentUser | null;
  upvotedQueryIdSet: Set<string>;
  onAddQuery: (input: {
    listingId: string | null;
    listingTitle: string;
    category: QueryCategory;
    authorName: string;
    authorRole: string;
    question: string;
  }) => void;
  onAddReply: (
    queryId: string,
    reply: {
      authorName: string;
      authorRole: string;
      isOrganizer: boolean;
      body: string;
    },
  ) => void;
  onDeleteQuery: (id: string) => void;
  onToggleUpvote: (id: string) => void;
  onSelectListing: (listing: Listing) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

type StatusFilter = 'all' | 'answered' | 'open';

function formatQueryDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function QueriesView({
  queries,
  listings,
  currentUser,
  upvotedQueryIdSet,
  onAddQuery,
  onAddReply,
  onDeleteQuery,
  onToggleUpvote,
  onSelectListing,
  onOpenLogin,
  onLogout,
}: QueriesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | QueryCategory>('All');
  const [composerOpen, setComposerOpen] = useState(false);

  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [category, setCategory] = useState<QueryCategory>('Schedule & Venue');
  const [authorName, setAuthorName] = useState<string>(currentUser?.name ?? '');
  const [authorRole, setAuthorRole] = useState<string>(currentUser?.major ?? '');
  const [question, setQuestion] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyAuthor, setReplyAuthor] = useState<string>(currentUser?.name ?? '');
  const [replyRole, setReplyRole] = useState<string>(currentUser?.major ?? '');
  const [replyAsOrganizer, setReplyAsOrganizer] = useState<boolean>(false);
  const [replyBody, setReplyBody] = useState<string>('');
  const [replyError, setReplyError] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const listingMap = useMemo(
    () => new Map(listings.map((item) => [item.id, item])),
    [listings],
  );

  // Put Campus Events first so event-related queries are easiest to select
  const orderedListings = useMemo(() => {
    const events = listings
      .filter((item) => item.type === 'event')
      .sort((a, b) => a.title.localeCompare(b.title));
    const others = listings
      .filter((item) => item.type !== 'event')
      .sort((a, b) => a.title.localeCompare(b.title));
    return { events, others };
  }, [listings]);

  const stats = useMemo(() => {
    const answered = queries.filter((q) => q.replies.length > 0).length;
    const open = queries.length - answered;
    return { total: queries.length, answered, open };
  }, [queries]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredQueries = useMemo(() => {
    return queries.filter((item) => {
      if (statusFilter === 'answered' && item.replies.length === 0) return false;
      if (statusFilter === 'open' && item.replies.length > 0) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;

      if (!normalizedSearch) return true;
      const replyHaystack = item.replies
        .map((r) => `${r.authorName} ${r.body}`)
        .join(' ');
      return [
        item.listingTitle,
        item.category,
        item.authorName,
        item.authorRole,
        item.question,
        replyHaystack,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [queries, statusFilter, categoryFilter, normalizedSearch]);

  const toggleComposer = () => {
    setFormError('');
    if (!authorName && currentUser?.name) setAuthorName(currentUser.name);
    if (!authorRole && currentUser?.major) setAuthorRole(currentUser.major);
    setComposerOpen((prev) => !prev);
  };

  const handleCreateQuery = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = (authorName || currentUser?.name || '').trim();
    const cleanRole = (authorRole || currentUser?.major || 'Campus Student').trim();
    const cleanQuestion = question.trim();

    if (!cleanName) {
      setFormError('Please enter your name or sign in as a student.');
      return;
    }
    if (cleanQuestion.length < 8) {
      setFormError('Please enter a clear question of at least 8 characters.');
      return;
    }

    const linkedListing = selectedListingId ? listingMap.get(selectedListingId) : null;

    onAddQuery({
      listingId: linkedListing ? linkedListing.id : null,
      listingTitle: linkedListing ? linkedListing.title : 'General Campus Event Inquiry',
      category,
      authorName: cleanName,
      authorRole: cleanRole,
      question: cleanQuestion,
    });

    setQuestion('');
    setSelectedListingId('');
    setCategory('Schedule & Venue');
    setFormError('');
    setComposerOpen(false);
  };

  const openReplyForm = (queryId: string) => {
    setReplyError('');
    setReplyBody('');
    setReplyAsOrganizer(false);
    if (!replyAuthor && currentUser?.name) setReplyAuthor(currentUser.name);
    if (!replyRole && currentUser?.major) setReplyRole(currentUser.major);
    setReplyOpenId((prev) => (prev === queryId ? null : queryId));
  };

  const handleSubmitReply = (event: FormEvent, queryId: string) => {
    event.preventDefault();
    const cleanAuthor = (replyAuthor || currentUser?.name || '').trim();
    const cleanRole = (
      replyRole ||
      (replyAsOrganizer ? 'Event Organizer' : currentUser?.major || 'Campus Student')
    ).trim();
    const cleanBody = replyBody.trim();

    if (!cleanAuthor) {
      setReplyError('Please enter your name.');
      return;
    }
    if (cleanBody.length < 5) {
      setReplyError('Please enter an answer of at least 5 characters.');
      return;
    }

    onAddReply(queryId, {
      authorName: cleanAuthor,
      authorRole: cleanRole,
      isOrganizer: replyAsOrganizer,
      body: cleanBody,
    });

    setReplyBody('');
    setReplyError('');
    setReplyOpenId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600"
        />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl border bg-gradient-to-br from-sky-50 to-blue-100 border-blue-200 shrink-0"
              aria-hidden="true"
            >
              <MessageCircleQuestion className="w-5 h-5 text-blue-700" />
            </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Event &amp; Campus Queries
              </h1>
              <span className="text-sm text-slate-600 tabular-nums">
                {stats.total > 0
                  ? `${stats.total} ${stats.total === 1 ? 'query' : 'queries'} · ${stats.answered} answered · ${stats.open} open`
                  : 'No queries yet'}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Ask questions about campus events, schedules, eligibility, or venue logistics and get answers from organizers and peers.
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
            onClick={toggleComposer}
            aria-expanded={composerOpen}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer shadow-xs"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{composerOpen ? 'Close Form' : 'Ask a Query'}</span>
          </button>
        </div>
        </div>
      </div>

      {/* Animated Ask Query Composer */}
      <AnimatePresence>
        {composerOpen && (
          <motion.form
            onSubmit={handleCreateQuery}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Ask an Event-Related Query
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close query form"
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
                  htmlFor="query-event-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Related Campus Event or Listing
                </label>
                <select
                  id="query-event-select"
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 cursor-pointer"
                >
                  <option value="">General Campus Event Inquiry</option>
                  {orderedListings.events.length > 0 && (
                    <optgroup label="Campus Events">
                      {orderedListings.events.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {orderedListings.others.length > 0 && (
                    <optgroup label="Deadlines & Opportunities">
                      {orderedListings.others.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="query-category-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Query Topic
                </label>
                <select
                  id="query-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as QueryCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 cursor-pointer"
                >
                  {QUERY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="query-author-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Your Name
                </label>
                <input
                  id="query-author-name"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g., Alex Rivera"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="query-author-role"
                  className="block text-xs font-medium text-slate-700"
                >
                  Year / Department (optional)
                </label>
                <input
                  id="query-author-role"
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g., Sophomore · Biology"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="query-question-input"
                className="block text-xs font-medium text-slate-700"
              >
                Your Question
              </label>
              <textarea
                id="query-question-input"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about check-in times, seating, prerequisites, dress code, recordings, or accessibility..."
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
                Post Query
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Search & Filters Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <label htmlFor="queries-search" className="sr-only">
              Search event queries
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="queries-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search queries by event, topic, or question..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear query search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter queries by answer status"
          >
            {(
              [
                { id: 'all', label: 'All Queries' },
                { id: 'answered', label: 'Answered' },
                { id: 'open', label: 'Needs Answer' },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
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

        {/* Topic Filter Buttons */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter queries by topic"
        >
          {(['All', ...QUERY_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Query Threads List */}
      {filteredQueries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {queries.length === 0 ? 'No event queries yet' : 'No matching event queries'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {queries.length === 0
              ? 'Ask a question about an upcoming campus event to get details from organizers and fellow students.'
              : 'Try clearing your search or switching the topic or status filter.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            {(searchQuery || statusFilter !== 'all' || categoryFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setCategoryFilter('All');
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={toggleComposer}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Ask a Query
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {filteredQueries.map((query, index) => {
              const linkedListing = query.listingId
                ? listingMap.get(query.listingId) ?? null
                : null;
              const isAnswered = query.replies.length > 0;
              const isUpvoted = upvotedQueryIdSet.has(query.id);
              const isReplying = replyOpenId === query.id;
              const isConfirmingDelete = confirmDeleteId === query.id;

              return (
                <motion.article
                  key={query.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{
                    duration: 0.18,
                    delay: Math.min(index, 6) * 0.025,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 space-y-4 shadow-xs transition-colors"
                >
                  {/* Unboxed metadata row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isAnswered ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isAnswered && (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isAnswered ? 'Answered' : 'Needs Answer'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{query.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatQueryDate(query.createdAt)}
                      </span>
                    </div>

                    <div className="text-slate-500">
                      Asked by{' '}
                      <span className="font-medium text-slate-800">
                        {query.authorName}
                      </span>
                      {query.authorRole && (
                        <span> · {query.authorRole}</span>
                      )}
                    </div>
                  </div>

                  {/* Linked Event Title & Question */}
                  <div className="space-y-1.5">
                    {linkedListing ? (
                      <button
                        type="button"
                        onClick={() => onSelectListing(linkedListing)}
                        className="inline-flex items-center gap-1 text-left text-xs font-semibold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
                      >
                        <span>{query.listingTitle}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <p className="text-xs font-semibold text-slate-600">
                        {query.listingTitle}
                      </p>
                    )}

                    <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                      {query.question}
                    </h3>
                  </div>

                  {/* Replies / Answers Thread */}
                  {query.replies.length > 0 && (
                    <div className="space-y-2.5 pl-4 border-l-2 border-blue-300">
                      {query.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="bg-blue-50/45 border border-blue-100 rounded-lg p-3.5 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-x-2 text-slate-600">
                              <span className="font-semibold text-slate-900">
                                {reply.authorName}
                              </span>
                              {reply.isOrganizer && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-blue-700">
                                    Organizer Response
                                  </span>
                                </>
                              )}
                              {!reply.isOrganizer && reply.authorRole && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{reply.authorRole}</span>
                                </>
                              )}
                            </div>
                            <span className="text-slate-400 tabular-nums">
                              {formatQueryDate(reply.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            {reply.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Reply Composer */}
                  <AnimatePresence>
                    {isReplying && (
                      <motion.form
                        onSubmit={(e) => handleSubmitReply(e, query.id)}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                      >
                        {replyError && (
                          <p role="alert" className="text-xs font-medium text-red-700">
                            {replyError}
                          </p>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={replyAuthor}
                            onChange={(e) => setReplyAuthor(e.target.value)}
                            placeholder="Your name or organization"
                            aria-label="Responder name"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                          />
                          <input
                            type="text"
                            value={replyRole}
                            onChange={(e) => setReplyRole(e.target.value)}
                            placeholder="Role or department (optional)"
                            aria-label="Responder role"
                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder="Write a helpful answer for students attending this event..."
                          aria-label="Answer text"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 resize-y"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={replyAsOrganizer}
                              onChange={(e) => setReplyAsOrganizer(e.target.checked)}
                              className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                            />
                            <span>Mark as event organizer / club lead</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReplyOpenId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                            >
                              <Send className="w-3 h-3" aria-hidden="true" />
                              <span>Post Answer</span>
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Card Footer Actions */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleUpvote(query.id)}
                        aria-pressed={isUpvoted}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                          isUpvoted
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Same Question ({query.upvoteCount})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openReplyForm(query.id)}
                        aria-expanded={isReplying}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                      >
                        <CornerDownRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                        <span>{isReplying ? 'Close Reply' : 'Answer Query'}</span>
                      </button>
                    </div>

                    {!isConfirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(query.id)}
                        aria-label={`Delete query by ${query.authorName}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteQuery(query.id);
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
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
