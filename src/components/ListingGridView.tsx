import {
  Bookmark,
  Briefcase,
  CalendarDays,
  Clock,
  LayoutGrid,
  LogIn,
  LogOut,
  Plus,
  Search,
  Table2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { CATEGORY_PRESETS, TYPE_LABELS } from '../data/seedListings';
import type {
  Listing,
  ListingType,
  SortOrder,
  StudentUser,
  ViewMode,
} from '../types/campus';
import { isUpcomingOrToday, parseListingDate } from '../utils/dateUtils';
import { buildDeadlineListings } from '../utils/deadlineUtils';
import { ListingCard } from './ListingCard';
import { ListingTableView } from './ListingTableView';

interface ListingGridViewProps {
  mode: 'events' | 'deadlines' | 'opportunities' | 'saved';
  currentUser: StudentUser | null;
  listings: Listing[];
  savedIdSet: Set<string>;
  attendingIdSet: Set<string>;
  reviewStatsMap: Map<string, { count: number; avg: number }>;
  queryCountMap: Map<string, number>;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onToggleSave: (id: string) => void;
  onToggleAttend: (id: string) => void;
  onReviewListing: (listing: Listing) => void;
  onQueryListing: (listing: Listing) => void;
  onSelectListing: (listing: Listing) => void;
  onOpenCreate: (defaultType?: ListingType) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  onClearAllSaved?: () => void;
  onBrowseDashboard?: () => void;
}

const SECTION_COPY: Record<
  ListingGridViewProps['mode'],
  {
    title: string;
    subtitle: string;
    defaultType?: ListingType;
    topAccent: string;
    iconBg: string;
    iconColor: string;
    Icon: typeof CalendarDays;
  }
> = {
  events: {
    title: 'Campus Events',
    subtitle: 'Talks, club build nights, workshops, and community showcases.',
    defaultType: 'event',
    topAccent: 'bg-gradient-to-r from-blue-600 to-indigo-600',
    iconBg: 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200',
    iconColor: 'text-blue-700',
    Icon: CalendarDays,
  },
  deadlines: {
    title: 'Deadlines & Event Last Dates',
    subtitle: 'Academic cutoffs, financial aid filings, and the last date for every campus event.',
    defaultType: 'deadline',
    topAccent: 'bg-gradient-to-r from-amber-500 to-orange-500',
    iconBg: 'bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200',
    iconColor: 'text-amber-700',
    Icon: Clock,
  },
  opportunities: {
    title: 'Career Opportunities',
    subtitle: 'Campus internships, research roles, part-time jobs, and fellowships.',
    defaultType: 'opportunity',
    topAccent: 'bg-gradient-to-r from-emerald-500 to-teal-600',
    iconBg: 'bg-gradient-to-br from-emerald-50 to-teal-100 border-emerald-200',
    iconColor: 'text-emerald-700',
    Icon: Briefcase,
  },
  saved: {
    title: 'Saved Items',
    subtitle: 'Events, deadlines, and opportunities you bookmarked for quick access.',
    topAccent: 'bg-gradient-to-r from-indigo-600 to-violet-600',
    iconBg: 'bg-gradient-to-br from-indigo-50 to-violet-100 border-indigo-200',
    iconColor: 'text-indigo-700',
    Icon: Bookmark,
  },
};

export function ListingGridView({
  mode,
  currentUser,
  listings,
  savedIdSet,
  attendingIdSet,
  reviewStatsMap,
  queryCountMap,
  viewMode,
  onViewModeChange,
  searchQuery,
  onSearchChange,
  onToggleSave,
  onToggleAttend,
  onReviewListing,
  onQueryListing,
  onSelectListing,
  onOpenCreate,
  onOpenLogin,
  onLogout,
  onClearAllSaved,
  onBrowseDashboard,
}: ListingGridViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [savedTypeFilter, setSavedTypeFilter] = useState<'all' | ListingType>('all');
  const [deadlineSourceFilter, setDeadlineSourceFilter] = useState<
    'all' | 'deadline' | 'event'
  >('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('soonest');
  const [confirmClearSaved, setConfirmClearSaved] = useState(false);

  const meta = SECTION_COPY[mode];
  const SectionIcon = meta.Icon;

  const scopedItems = useMemo(() => {
    if (mode === 'saved') {
      return listings.filter((item) => savedIdSet.has(item.id));
    }
    if (mode === 'deadlines') {
      return buildDeadlineListings(listings);
    }
    const targetType = meta.defaultType;
    return listings.filter((item) => item.type === targetType);
  }, [listings, mode, meta.defaultType, savedIdSet]);

  const categories = useMemo(() => {
    const categorySet = new Set<string>();
    if (mode !== 'saved' && meta.defaultType) {
      for (const preset of CATEGORY_PRESETS[meta.defaultType]) {
        categorySet.add(preset);
      }
    }
    for (const item of scopedItems) {
      if (item.category) categorySet.add(item.category);
    }
    return ['All', ...Array.from(categorySet).sort((a, b) => a.localeCompare(b))];
  }, [mode, meta.defaultType, scopedItems]);

  const effectiveCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : 'All';

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredAndSorted = useMemo(() => {
    const filtered = scopedItems.filter((item) => {
      if (mode === 'saved' && savedTypeFilter !== 'all' && item.type !== savedTypeFilter) {
        return false;
      }
      if (
        mode === 'deadlines' &&
        deadlineSourceFilter !== 'all' &&
        item.type !== deadlineSourceFilter
      ) {
        return false;
      }
      if (effectiveCategory !== 'All' && item.category !== effectiveCategory) {
        return false;
      }
      if (normalizedQuery) {
        const haystack = [
          item.title,
          item.description,
          item.category,
          item.location,
          item.organizer,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'title') {
        return a.title.localeCompare(b.title);
      }
      const timeA = parseListingDate(a.date)?.getTime() ?? 0;
      const timeB = parseListingDate(b.date)?.getTime() ?? 0;

      if (sortOrder === 'latest') {
        return timeB - timeA;
      }

      const aUpcoming = isUpcomingOrToday(a.date);
      const bUpcoming = isUpcomingOrToday(b.date);
      if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
      return aUpcoming ? timeA - timeB : timeB - timeA;
    });
  }, [
    scopedItems,
    mode,
    savedTypeFilter,
    deadlineSourceFilter,
    effectiveCategory,
    normalizedQuery,
    sortOrder,
  ]);

  const hasActiveFilters =
    Boolean(normalizedQuery) ||
    effectiveCategory !== 'All' ||
    (mode === 'saved' && savedTypeFilter !== 'all') ||
    (mode === 'deadlines' && deadlineSourceFilter !== 'all');

  const clearFilters = () => {
    onSearchChange('');
    setSelectedCategory('All');
    setSavedTypeFilter('all');
    setDeadlineSourceFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Section Header Banner Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className={`h-1 w-full ${meta.topAccent}`} aria-hidden="true" />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
          <span
            className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border shrink-0 ${meta.iconBg}`}
            aria-hidden="true"
          >
            <SectionIcon className={`w-5 h-5 ${meta.iconColor}`} />
          </span>
          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {meta.title}
              </h1>
              <span className="text-sm text-slate-500 tabular-nums">
                {filteredAndSorted.length}{' '}
                {filteredAndSorted.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <p className="text-sm text-slate-600">{meta.subtitle}</p>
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

          {mode === 'saved' && scopedItems.length > 0 && onClearAllSaved && (
            !confirmClearSaved ? (
              <button
                type="button"
                onClick={() => setConfirmClearSaved(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Clear saved</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
                <span className="text-slate-700 font-medium">Clear all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllSaved();
                    setConfirmClearSaved(false);
                  }}
                  className="px-2 py-1 font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearSaved(false)}
                  className="px-2 py-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )
          )}

          {mode !== 'saved' && (
            <button
              type="button"
              onClick={() => onOpenCreate(meta.defaultType)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Post {TYPE_LABELS[meta.defaultType!]}</span>
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Search, Sort, View Mode & Filter Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor={`search-${mode}`} className="sr-only">
              Search {meta.title}
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={`search-${mode}`}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={`Search ${meta.title.toLowerCase()} by keyword, location, or organizer...`}
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-44">
              <label htmlFor={`sort-${mode}`} className="sr-only">
                Sort listings
              </label>
              <select
                id={`sort-${mode}`}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 cursor-pointer"
              >
                <option value="soonest">Sort: Soonest first</option>
                <option value="latest">Sort: Latest date</option>
                <option value="title">Sort: Title (A–Z)</option>
              </select>
            </div>

            <div
              className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg shrink-0"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('cards')}
                aria-pressed={viewMode === 'cards'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                aria-pressed={viewMode === 'table'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Source filter for Deadlines section (Academic Deadlines vs Event Last Dates) */}
        {mode === 'deadlines' && scopedItems.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter deadlines by source"
          >
            {(
              [
                { id: 'all', label: 'All Deadlines & Event Last Dates' },
                { id: 'deadline', label: 'Academic Deadlines' },
                { id: 'event', label: 'Event Last Dates' },
              ] as const
            ).map((opt) => {
              const active = deadlineSourceFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeadlineSourceFilter(opt.id)}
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
        )}

        {/* Type filter for Saved section */}
        {mode === 'saved' && scopedItems.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter saved items by type"
          >
            {(
              [
                { id: 'all', label: 'All types' },
                { id: 'event', label: 'Events' },
                { id: 'deadline', label: 'Deadlines' },
                { id: 'opportunity', label: 'Opportunities' },
              ] as const
            ).map((opt) => {
              const active = savedTypeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSavedTypeFilter(opt.id)}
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
        )}

        {/* Interactive Category Filter Buttons */}
        {categories.length > 1 && (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by category"
          >
            {categories.map((cat) => {
              const isActive = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer ${
                    isActive
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results or Empty State */}
      <AnimatePresence mode="wait">
        {filteredAndSorted.length === 0 ? (
          <motion.div
            key="grid-empty"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {mode === 'saved' && scopedItems.length === 0
                ? 'No saved items yet'
                : `No matching ${meta.title.toLowerCase()}`}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {mode === 'saved' && scopedItems.length === 0
                ? 'Bookmark any event, academic deadline, or career opportunity to keep it handy here.'
                : hasActiveFilters
                  ? 'Try clearing your search term or selecting a different category.'
                  : 'There are currently no listings in this section. Organizers can post a new listing anytime.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              {mode === 'saved' && scopedItems.length === 0 && onBrowseDashboard && (
                <button
                  type="button"
                  onClick={onBrowseDashboard}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  Browse Dashboard
                </button>
              )}
              {mode !== 'saved' && (
                <button
                  type="button"
                  onClick={() => onOpenCreate(meta.defaultType)}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  Add {TYPE_LABELS[meta.defaultType!]}
                </button>
              )}
            </div>
          </motion.div>
        ) : viewMode === 'table' ? (
          <motion.div
            key="grid-table"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <ListingTableView
              listings={filteredAndSorted}
              savedIdSet={savedIdSet}
              attendingIdSet={attendingIdSet}
              reviewStatsMap={reviewStatsMap}
              queryCountMap={queryCountMap}
              onToggleSave={onToggleSave}
              onToggleAttend={onToggleAttend}
              onReview={onReviewListing}
              onQuery={onQueryListing}
              onSelect={onSelectListing}
              showTypeColumn={mode === 'saved' || mode === 'deadlines'}
              isDeadlineContext={mode === 'deadlines'}
            />
          </motion.div>
        ) : (
          <motion.div
            key="grid-cards"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filteredAndSorted.map((item, idx) => (
              <ListingCard
                key={item.id}
                listing={item}
                index={idx}
                isSaved={savedIdSet.has(item.id)}
                isAttending={attendingIdSet.has(item.id)}
                isDeadlineContext={mode === 'deadlines'}
                reviewSummary={reviewStatsMap.get(item.id)}
                queryCount={queryCountMap.get(item.id) ?? 0}
                onToggleSave={onToggleSave}
                onToggleAttend={onToggleAttend}
                onReview={onReviewListing}
                onQuery={onQueryListing}
                onSelect={onSelectListing}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
