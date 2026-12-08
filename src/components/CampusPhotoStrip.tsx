import { ArrowUpRight, Camera } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { CAMPUS_SPACE_GALLERY, type CampusSpaceCard } from '../data/campusPhotos';
import type { ActiveSection } from '../types/campus';

interface CampusPhotoStripProps {
  onSelectSpace: (filterKeyword: string, targetSection?: ActiveSection) => void;
}

function SpacePhotoTile({
  space,
  index,
  className,
  onSelectSpace,
}: {
  space: CampusSpaceCard;
  index: number;
  className: string;
  onSelectSpace: (filterKeyword: string, targetSection?: ActiveSection) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      transition={{
        duration: 0.22,
        delay: index * 0.04,
        ease: [0.16, 1, 0.3, 1],
      }}
      onClick={() => onSelectSpace(space.filterKeyword, space.targetSection)}
      className={`group relative w-full rounded-2xl overflow-hidden border border-slate-200 hover:border-indigo-300 bg-slate-900 text-left shadow-xs hover:shadow-lg transition-[box-shadow,border-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer ${className}`}
    >
      {!imgFailed ? (
        <img
          src={space.photo.src}
          alt={space.photo.alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-slate-900 flex items-center justify-center"
        >
          <Camera className="w-8 h-8 text-indigo-300" />
        </div>
      )}

      {/* Measured contrast scrim with subtle collegiate indigo depth */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-indigo-950/90 via-slate-950/35 to-transparent"
      />

      {/* Subtle kinetic corner frame on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-xl border border-white/0 group-hover:border-sky-300/35 transition-colors duration-200"
      />

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h3 className="font-display text-base font-semibold text-white leading-snug">
            {space.title}
          </h3>
          <p className="text-xs sm:text-sm text-sky-100/90 line-clamp-1">
            {space.subtitle}
          </p>
        </div>
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 group-hover:bg-blue-600/80 backdrop-blur-xs text-white shrink-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
    </motion.button>
  );
}

export function CampusPhotoStrip({ onSelectSpace }: CampusPhotoStripProps) {
  return (
    <section aria-labelledby="campus-spaces-heading" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 border border-indigo-200/80 text-indigo-700 shrink-0"
            aria-hidden="true"
          >
            <Camera className="w-4 h-4" />
          </span>
          <div>
            <h2
              id="campus-spaces-heading"
              className="font-display text-xl font-semibold text-slate-900"
            >
              Across Campus
            </h2>
            <p className="text-sm text-slate-600">
              Select a campus space to view events, deadlines, or opportunities hosted there.
            </p>
          </div>
        </div>
      </div>

      {/* Balanced 6-column Bento Grid: 2 large wide cards on top, 3 crisp cards below */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5">
        {CAMPUS_SPACE_GALLERY.map((space, index) => {
          const spanClass =
            index < 2
              ? 'lg:col-span-3 aspect-[16/10]'
              : 'lg:col-span-2 aspect-[4/3]';
          return (
            <SpacePhotoTile
              key={space.id}
              space={space}
              index={index}
              className={spanClass}
              onSelectSpace={onSelectSpace}
            />
          );
        })}
      </div>
    </section>
  );
}
