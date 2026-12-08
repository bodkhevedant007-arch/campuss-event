import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  LayoutGrid,
  LogIn,
  LogOut,
  RotateCcw,
  Search,
  Table2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { TYPE_LABELS } from '../data/seedListings';
import type {
  ActiveSection,
  CampusNotice,
  DashboardTimeFilter,
  Listing,
  ListingType,
  StudentUser,
  ViewMode,
} from '../types/campus';
import {
  extractDatePart,
  formatCompactDate,
  getRelativeDateInfo,
  isUpcomingOrToday,
  parseListingDate,
} from '../utils/dateUtils';
import { buildDeadlineListings } from '../utils/deadlineUtils';
import { CampusDirectory } from './CampusDirectory';
import { CampusHeroMotionGraphic } from './CampusHeroMotionGraphic';
import { CampusNoticeBoard } from './CampusNoticeBoard';
import { CampusPhotoStrip } from './CampusPhotoStrip';
import { ListingCard } from './ListingCard';
import { ListingTableView } from './ListingTableView';

interface DashboardViewProps {
  now: Date;
  currentUser: StudentUser | null;
  listings: Listing[];
  notices: CampusNotice[];
  savedIdSet: Set<string>;
  attendingIdSet: Set<string>;
  reviewStatsMap: Map<string, { count: number; avg: number }>;
  queryCountMap: Map<string, number>;
  searchQuery: string;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onSearchChange: (value: string) => void;
  onToggleSave: (id: string) => void;
  onToggleAttend: (id: string) => void;
  onReviewListing: (listing: Listing) => void;
  onQueryListing: (listing: Listing) => void;
  onSelectListing: (listing: Listing) => void;
  onNavigate: (section: ActiveSection) => void;
  onOpenCreate: (defaultType?: ListingType) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  onAddNotice: (notice: Omit<CampusNotice, 'id' | 'createdAt'>) => void;
  onDeleteNotice: (id: string) => void;
  onResetSampleData: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/campus_quad_hero_1796706615399.jpg';

function sortByUpcomingFirst(items: Listing[]): Listing[] {
  return [...items].sort((a, b) => {
    const aUpcoming = isUpcomingOrToday(a.date);
    const bUpcoming = isUpcomingOrToday(b.date);
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;

    const timeA = parseListingDate(a.date)?.getTime() ?? 0;
    const timeB = parseListingDate(b.date)?.getTime() ?? 0;
    return aUpcoming ? timeA - timeB : timeB - timeA;
  });
}

function formatLiveClock(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function buildIsoDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DashboardView({
  now,
  currentUser,
  listings,
  notices,
  savedIdSet,
  attendingIdSet,
  reviewStatsMap,
  queryCountMap,
  searchQuery,
  viewMode,
  onViewModeChange,
  onSearchChange,
  onToggleSave,
  onToggleAttend,
  onReviewListing,
  onQueryListing,
  onSelectListing,
  onNavigate,
  onOpenCreate,
  onOpenLogin,
  onLogout,
  onAddNotice,
  onDeleteNotice,
  onResetSampleData,
}: DashboardViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [timeFilter, setTimeFilter] = useState<DashboardTimeFilter>('all');
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Top 4 soonest upcoming listings for the live Hero Spotlight
  const spotlightItems = useMemo(() => {
    return sortByUpcomingFirst(
      listings.filter((item) => isUpcomingOrToday(item.date)),
    ).slice(0, 4);
  }, [listings]);

  useEffect(() => {
    if (spotlightPaused || spotlightItems.length <= 1) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightItems.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [spotlightPaused, spotlightItems.length]);

  const activeSpotlight =
    spotlightItems.length > 0
      ? spotlightItems[spotlightIndex % spotlightItems.length]
      : null;

  // Next 7 calendar days with item counts
  const weekDays = useMemo(() => {
    const countByDay = new Map<string, number>();
    for (const item of listings) {
      const dayIso = extractDatePart(item.date);
      if (dayIso) {
        countByDay.set(dayIso, (countByDay.get(dayIso) ?? 0) + 1);
      }
    }

    const days: Array<{
      iso: string;
      weekday: string;
      dayNum: string;
      monthShort: string;
      count: number;
      isToday: boolean;
    }> = [];

    for (let offset = 0; offset < 7; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      const iso = buildIsoDay(d);
      days.push({
        iso,
        weekday: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d),
        dayNum: String(d.getDate()),
        monthShort: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d),
        count: countByDay.get(iso) ?? 0,
        isToday: offset === 0,
      });
    }
    return days;
  }, [listings, now]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (selectedDayIso && extractDatePart(item.date) !== selectedDayIso) {
        return false;
      }

      if (timeFilter === 'week') {
        const rel = getRelativeDateInfo(item.date);
        if (rel.diffDays < 0 || rel.diffDays > 7) return false;
      } else if (timeFilter === 'attending') {
        if (!attendingIdSet.has(item.id)) return false;
      }

      if (!normalizedQuery) return true;
      return [item.title, item.description, item.category, item.location, item.organizer]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [listings, selectedDayIso, timeFilter, attendingIdSet, normalizedQuery]);

  const counts = useMemo(() => {
    const upcomingEvents = listings.filter(
      (item) => item.type === 'event' && isUpcomingOrToday(item.date),
    ).length;
    const upcomingDeadlines = buildDeadlineListings(listings).filter((item) =>
      isUpcomingOrToday(item.date),
    ).length;
    const activeOpportunities = listings.filter(
      (item) => item.type === 'opportunity' && isUpcomingOrToday(item.date),
    ).length;
    return {
      upcomingEvents,
      upcomingDeadlines,
      activeOpportunities,
      saved: savedIdSet.size,
      attending: attendingIdSet.size,
    };
  }, [listings, savedIdSet, attendingIdSet]);

  const sections: Array<{
    type: ListingType;
    targetSection: ActiveSection;
    title: string;
    subtitle: string;
    items: Listing[];
    emptyText: string;
    iconBg: string;
    iconColor: string;
    Icon: typeof CalendarDays;
  }> = useMemo(() => {
    const events = sortByUpcomingFirst(
      filteredListings.filter((item) => item.type === 'event'),
    ).slice(0, 3);

    const deadlines = sortByUpcomingFirst(
      buildDeadlineListings(filteredListings),
    ).slice(0, 3);

    const opportunities = sortByUpcomingFirst(
      filteredListings.filter((item) => item.type === 'opportunity'),
    ).slice(0, 3);

    return [
      {
        type: 'event',
        targetSection: 'events',
        title: 'Upcoming Events',
        subtitle: 'Workshops, talks, and student organization gatherings.',
        items: events,
        emptyText: 'No campus events match your current filter.',
        iconBg: 'bg-blue-50 border-blue-200',
        iconColor: 'text-blue-700',
        Icon: CalendarDays,
      },
      {
        type: 'deadline',
        targetSection: 'deadlines',
        title: 'Deadlines & Event Last Dates',
        subtitle: 'Academic cutoffs, financial aid filings, and event registration last dates.',
        items: deadlines,
        emptyText: 'No academic deadlines or event last dates match your current filter.',
        iconBg: 'bg-amber-50 border-amber-200',
        iconColor: 'text-amber-700',
        Icon: Clock,
      },
      {
        type: 'opportunity',
        targetSection: 'opportunities',
        title: 'Career Opportunities',
        subtitle: 'Internships, research assistantships, and campus fellowships.',
        items: opportunities,
        emptyText: 'No career opportunities match your current filter.',
        iconBg: 'bg-emerald-50 border-emerald-200',
        iconColor: 'text-emerald-700',
        Icon: Briefcase,
      },
    ];
  }, [filteredListings]);

  const allSortedForTable = useMemo(
    () => sortByUpcomingFirst(filteredListings),
    [filteredListings],
  );

  const handleFilterByBuilding = (keyword: string) => {
    setTimeFilter('all');
    setSelectedDayIso(null);
    onSearchChange(keyword);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalMatches = filteredListings.length;
  const hasFilterActive =
    Boolean(normalizedQuery) || timeFilter !== 'all' || selectedDayIso !== null;

  return (
    <div className="space-y-10">
      {/* Editorial Campus Hero Banner with Motion Graphics & Live Spotlight */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-md">
        {!heroImageFailed ? (
          <motion.img
            src={HERO_IMAGE_PATH}
            alt="Sunlit university campus quad and library courtyard with students walking along stone pathways"
            referrerPolicy="no-referrer"
            onError={() => setHeroImageFailed(true)}
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 flex items-center justify-end pr-12 opacity-90"
          >
            <GraduationCap className="w-40 h-40 text-white/10" />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-indigo-950/92 via-blue-950/78 to-teal-950/55"
        />

        <CampusHeroMotionGraphic />

        <div className="relative z-10 px-6 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Hero Headline & Live Clock */}
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-medium text-sky-200 tracking-wide tabular-nums">
                University Campus Hub · {formatLiveClock(now)}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.5rem] font-bold tracking-tight text-white leading-[1.12] text-balance">
                Everything happening on campus, in one place.
              </h1>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-xl">
                Browse upcoming campus events, track academic deadlines, check live
                building hours, and participate in campus activities.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {currentUser ? (
                  <div className="inline-flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-lg bg-slate-950/65 border border-white/15 backdrop-blur-sm text-xs text-slate-100">
                    <span className="inline-flex items-center gap-1.5 font-medium text-white">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>{currentUser.name}</span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-300 truncate max-w-[180px]">
                      {currentUser.email}
                    </span>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="inline-flex items-center gap-1 text-blue-200 hover:text-white font-medium whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Log out</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-900 bg-white hover:bg-blue-50 rounded-lg transition-colors shadow-xs cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-blue-700" aria-hidden="true" />
                    <span>Student Log In</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right: Interactive Next-Up Campus Spotlight */}
            {activeSpotlight && (
              <div
                className="lg:col-span-5"
                onMouseEnter={() => setSpotlightPaused(true)}
                onMouseLeave={() => setSpotlightPaused(false)}
                onFocus={() => setSpotlightPaused(true)}
                onBlur={() => setSpotlightPaused(false)}
              >
                <div className="relative overflow-hidden bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-xl p-5 text-white space-y-3 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-blue-200">
                      Next up on campus
                    </span>
                    {spotlightItems.length > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSpotlightIndex(
                              (prev) =>
                                (prev - 1 + spotlightItems.length) %
                                spotlightItems.length,
                            )
                          }
                          aria-label="Previous upcoming highlight"
                          className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="text-xs text-slate-300 tabular-nums px-1">
                          {(spotlightIndex % spotlightItems.length) + 1}/
                          {spotlightItems.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSpotlightIndex(
                              (prev) => (prev + 1) % spotlightItems.length,
                            )
                          }
                          aria-label="Next upcoming highlight"
                          className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSpotlight.id}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-300">
                        <span className="font-semibold text-white">
                          {TYPE_LABELS[activeSpotlight.type]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeSpotlight.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300 font-medium tabular-nums">
                          {getRelativeDateInfo(activeSpotlight.date).label}
                        </span>
                      </div>

                      <h2 className="font-display text-base sm:text-lg font-semibold text-white leading-snug line-clamp-1">
                        {activeSpotlight.title}
                      </h2>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-slate-300 truncate tabular-nums">
                          {formatCompactDate(activeSpotlight.date)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectListing(activeSpotlight)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {spotlightItems.length > 1 && (
                    <div
                      className="absolute inset-x-0 bottom-0 h-1 bg-white/10 overflow-hidden"
                      aria-hidden="true"
                    >
                      <motion.div
                        key={`${activeSpotlight.id}-${spotlightPaused ? 'paused' : 'play'}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: spotlightPaused ? 0.35 : 1 }}
                        transition={{
                          duration: spotlightPaused ? 0.2 : 6.5,
                          ease: 'linear',
                        }}
                        className="h-full w-full origin-left bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Summary Metric Strip (5 color-coded columns) */}
      <section aria-label="Campus summary counts">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="p-4 sm:p-5 text-left hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 cursor-pointer border-t-2 border-t-blue-600"
          >
            <div>
              <p className="text-xs font-medium text-slate-600">Upcoming Events</p>
              <p className="mt-1 font-display text-2xl font-bold text-blue-700 tabular-nums">
                {counts.upcomingEvents}
              </p>
            </div>
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-blue-100/80 border border-blue-200 text-blue-700 shrink-0"
              aria-hidden="true"
            >
              <CalendarDays className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('deadlines')}
            className="p-4 sm:p-5 text-left hover:bg-amber-50/50 transition-colors border-l border-slate-200 lg:border-l-0 flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 cursor-pointer border-t-2 border-t-amber-500"
          >
            <div>
              <p className="text-xs font-medium text-slate-600">Open Deadlines</p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
                {counts.upcomingDeadlines}
              </p>
            </div>
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-amber-100/80 border border-amber-200 text-amber-700 shrink-0"
              aria-hidden="true"
            >
              <Clock className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('opportunities')}
            className="p-4 sm:p-5 text-left hover:bg-emerald-50/50 transition-colors sm:border-l lg:border-l-0 border-slate-200 flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 cursor-pointer border-t-2 border-t-emerald-500"
          >
            <div>
              <p className="text-xs font-medium text-slate-600">Career Roles</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                {counts.activeOpportunities}
              </p>
            </div>
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-100/80 border border-emerald-200 text-emerald-700 shrink-0"
              aria-hidden="true"
            >
              <Briefcase className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('saved')}
            className="p-4 sm:p-5 text-left hover:bg-indigo-50/50 transition-colors border-l sm:border-l-0 border-slate-200 flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 cursor-pointer border-t-2 border-t-indigo-500"
          >
            <div>
              <p className="text-xs font-medium text-slate-600">Saved by You</p>
              <p className="mt-1 font-display text-2xl font-bold text-indigo-700 tabular-nums">
                {counts.saved}
              </p>
            </div>
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-100/80 border border-indigo-200 text-indigo-700 shrink-0"
              aria-hidden="true"
            >
              <Bookmark className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedDayIso(null);
              setTimeFilter((prev) => (prev === 'attending' ? 'all' : 'attending'));
            }}
            aria-pressed={timeFilter === 'attending'}
            className={`p-4 sm:p-5 text-left transition-colors col-span-2 sm:col-span-2 lg:col-span-1 sm:border-l lg:border-l-0 border-slate-200 flex items-center justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 cursor-pointer border-t-2 border-t-teal-500 ${
              timeFilter === 'attending' ? 'bg-teal-50/80' : 'hover:bg-teal-50/50'
            }`}
          >
            <div>
              <p className="text-xs font-medium text-slate-600">Participating</p>
              <p className="mt-1 font-display text-2xl font-bold text-teal-700 tabular-nums">
                {counts.attending}
              </p>
            </div>
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-teal-100/80 border border-teal-200 text-teal-700 shrink-0"
              aria-hidden="true"
            >
              <Users className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* Workspace Filter Toolbar + Interactive 7-Day Campus Week Strip */}
      <section aria-label="Campus week schedule" className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="dashboard-search" className="sr-only">
                Search all campus listings
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="dashboard-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search events, buildings, deadlines, or roles..."
                className="w-full pl-10 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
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

            <div
              className="inline-flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter dashboard schedule"
            >
              {(
                [
                  { id: 'all', label: 'All Listings' },
                  { id: 'week', label: 'Next 7 Days' },
                  { id: 'attending', label: `My Participating (${counts.attending})` },
                ] as const
              ).map((item) => {
                const active = timeFilter === item.id && selectedDayIso === null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedDayIso(null);
                      setTimeFilter(item.id);
                    }}
                    aria-pressed={active}
                    className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {hasFilterActive && (
                <button
                  type="button"
                  onClick={() => {
                    setTimeFilter('all');
                    setSelectedDayIso(null);
                    onSearchChange('');
                  }}
                  className="px-2 py-1 text-xs font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2 whitespace-nowrap cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start lg:self-auto shrink-0"
            role="group"
            aria-label="Dashboard layout view"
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

        {/* 7-Day Interactive Calendar Strip */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div
            className="min-w-[560px] grid grid-cols-7 gap-2.5"
            role="group"
            aria-label="Filter by day in the next 7 days"
          >
            {weekDays.map((day) => {
              const isSelected = selectedDayIso === day.iso;
              return (
                <motion.button
                  key={day.iso}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setTimeFilter('all');
                    setSelectedDayIso((prev) => (prev === day.iso ? null : day.iso));
                  }}
                  aria-pressed={isSelected}
                  className={`relative px-2.5 py-3 rounded-xl border text-center transition-colors duration-150 cursor-pointer overflow-hidden ${
                    isSelected
                      ? 'border-blue-700 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="calendar-day-highlight"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-700"
                    />
                  )}
                  <span
                    className={`relative z-10 block text-xs font-medium whitespace-nowrap ${
                      isSelected
                        ? 'text-blue-100'
                        : day.isToday
                          ? 'text-blue-700 font-semibold'
                          : 'text-slate-600'
                    }`}
                  >
                    {day.isToday ? 'Today' : day.weekday}
                  </span>
                  <span className="relative z-10 mt-0.5 block font-display text-base sm:text-lg font-bold tabular-nums">
                    {day.dayNum}
                  </span>
                  <span
                    className={`relative z-10 mt-0.5 block text-[11px] tabular-nums whitespace-nowrap ${
                      isSelected
                        ? 'text-sky-100'
                        : day.count > 0
                          ? 'text-indigo-700 font-semibold'
                          : 'text-slate-400'
                    }`}
                  >
                    {day.count} {day.count === 1 ? 'item' : 'items'}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Listings Display with Smooth Mode Crossfade */}
      <AnimatePresence mode="wait">
        {hasFilterActive && totalMatches === 0 ? (
          <motion.section
            key="dashboard-empty"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {timeFilter === 'attending' && !normalizedQuery && !selectedDayIso
                ? 'Not participating in any events yet'
                : 'No matching listings found'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {timeFilter === 'attending' && !normalizedQuery && !selectedDayIso
                ? 'Click Participate on any campus event or opportunity to log in and build your schedule.'
                : 'Nothing scheduled matched your selected day, search, or schedule filter.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setTimeFilter('all');
                  setSelectedDayIso(null);
                  onSearchChange('');
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Show All Listings
              </button>
              <button
                type="button"
                onClick={() => onOpenCreate()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Add Listing
              </button>
            </div>
          </motion.section>
        ) : viewMode === 'table' ? (
          <motion.section
            key="dashboard-table"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <span
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 shrink-0"
                  aria-hidden="true"
                >
                  <Table2 className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    {selectedDayIso
                      ? `Campus Schedule for ${selectedDayIso}`
                      : 'All Campus Listings & Attendance'}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Review dates, locations, and attendance capacity across all campus items.
                  </p>
                </div>
              </div>
              <span className="text-sm text-slate-500 tabular-nums">
                {allSortedForTable.length}{' '}
                {allSortedForTable.length === 1 ? 'listing' : 'listings'}
              </span>
            </div>

            <ListingTableView
              listings={allSortedForTable}
              savedIdSet={savedIdSet}
              attendingIdSet={attendingIdSet}
              reviewStatsMap={reviewStatsMap}
              queryCountMap={queryCountMap}
              onToggleSave={onToggleSave}
              onToggleAttend={onToggleAttend}
              onReview={onReviewListing}
              onQuery={onQueryListing}
              onSelect={onSelectListing}
            />
          </motion.section>
        ) : (
          <motion.div
            key="dashboard-cards"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-10"
          >
            {sections.map((section) => {
              const SectionIcon = section.Icon;
              return (
                <section key={section.type} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border shrink-0 ${section.iconBg}`}
                        aria-hidden="true"
                      >
                        <SectionIcon className={`w-4 h-4 ${section.iconColor}`} />
                      </span>
                      <div>
                        <h2 className="font-display text-xl font-semibold text-slate-900">
                          {section.title}
                        </h2>
                        <p className="text-sm text-slate-600">{section.subtitle}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(section.targetSection)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 self-start sm:self-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-sm cursor-pointer"
                    >
                      <span>View all</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {section.items.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-sm text-slate-600">{section.emptyText}</p>
                      <button
                        type="button"
                        onClick={() => onOpenCreate(section.type)}
                        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        Post {section.type}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {section.items.map((item, idx) => (
                        <ListingCard
                          key={item.id}
                          listing={item}
                          index={idx}
                          isSaved={savedIdSet.has(item.id)}
                          isAttending={attendingIdSet.has(item.id)}
                          isDeadlineContext={section.type === 'deadline'}
                          reviewSummary={reviewStatsMap.get(item.id)}
                          queryCount={queryCountMap.get(item.id) ?? 0}
                          onToggleSave={onToggleSave}
                          onToggleAttend={onToggleAttend}
                          onReview={onReviewListing}
                          onQuery={onQueryListing}
                          onSelect={onSelectListing}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Campus Photo Gallery: Across Campus */}
      <CampusPhotoStrip
        onSelectSpace={(keyword, targetSection) => {
          if (targetSection) {
            onNavigate(targetSection);
            return;
          }
          handleFilterByBuilding(keyword);
        }}
      />

      {/* Campus Notice Board & Campus Buildings Directory */}
      <section aria-label="Campus notice board and building directory" className="pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <CampusNoticeBoard
            notices={notices}
            onAddNotice={onAddNotice}
            onDeleteNotice={onDeleteNotice}
          />
          <CampusDirectory now={now} onFilterByBuilding={handleFilterByBuilding} />
        </div>
      </section>

      {/* Quiet Organizer Data Control Bar */}
      <section className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
        <p>
          Listings, notices, saved bookmarks, and attendance RSVPs are stored locally in
          your browser&apos;s{' '}
          <span className="font-mono-tabular text-slate-700">localStorage</span>.
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore sample data</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-slate-700 font-medium">
              Reset all listings, notices, and bookmarks?
            </span>
            <button
              type="button"
              onClick={() => {
                onResetSampleData();
                setConfirmReset(false);
              }}
              className="px-2.5 py-1 font-medium text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1 font-medium text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
