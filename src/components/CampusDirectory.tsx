import { Building2, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getFacilityCampusPhoto } from '../data/campusPhotos';
import { CAMPUS_FACILITIES, getFacilityStatus } from '../data/campusResources';

interface CampusDirectoryProps {
  now: Date;
  onFilterByBuilding: (keyword: string) => void;
}

function FacilityThumb({
  facilityId,
  shortCode,
}: {
  facilityId: string;
  shortCode: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const photo = getFacilityCampusPhoto(facilityId);

  if (imgFailed) {
    return (
      <div
        aria-hidden="true"
        className="w-20 h-14 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-xs font-mono-tabular font-semibold text-slate-600"
      >
        {shortCode}
      </div>
    );
  }

  return (
    <div className="w-20 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 shadow-xs">
      <img
        src={photo.src}
        alt={photo.alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function CampusDirectory({ now, onFilterByBuilding }: CampusDirectoryProps) {
  const [query, setQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);

  const filteredFacilities = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAMPUS_FACILITIES.filter((fac) => {
      if (openOnly && !getFacilityStatus(fac, now).isOpen) {
        return false;
      }
      if (!q) return true;
      return [fac.name, fac.shortCode, fac.category, fac.services, fac.locationDetail]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [query, openOnly, now]);

  return (
    <section
      aria-labelledby="campus-directory-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-xs"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-teal-500 via-cyan-600 to-blue-600"
      />
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-teal-50 to-sky-100 border border-teal-200 text-teal-700 shrink-0"
            aria-hidden="true"
          >
            <Building2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="campus-directory-heading"
              className="font-display text-base font-semibold text-slate-900"
            >
              Campus Buildings &amp; Hours
            </h2>
            <p className="text-xs text-slate-600">
              Live daily hours, services, and building extensions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpenOnly((prev) => !prev)}
            aria-pressed={openOnly}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              openOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Open now
          </button>

          <div className="relative w-40 sm:w-44">
            <label htmlFor="directory-search" className="sr-only">
              Filter campus buildings
            </label>
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="directory-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find building..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-blue-700"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear building search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredFacilities.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">
            No matching campus buildings
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpenOnly(false);
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          {filteredFacilities.map((facility) => {
            const status = getFacilityStatus(facility, now);
            return (
              <li
                key={facility.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <FacilityThumb
                    facilityId={facility.id}
                    shortCode={facility.shortCode}
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono-tabular text-xs font-semibold text-teal-700">
                        {facility.shortCode}
                      </span>
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {facility.name}
                      </h3>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          status.isOpen ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <p className="text-[13px] text-slate-700">{facility.services}</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {facility.locationDetail} · {status.hoursText} · {facility.contact}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onFilterByBuilding(facility.searchMatchKeyword)}
                  className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                >
                  Find listings
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
