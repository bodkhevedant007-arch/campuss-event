import { AlertCircle, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CATEGORY_PRESETS, TYPE_LABELS } from '../data/seedListings';
import type {
  Listing,
  ListingFormErrors,
  ListingFormValues,
  ListingType,
} from '../types/campus';
import {
  combineDateAndTime,
  extractDatePart,
  extractTimePart,
  parseListingDate,
} from '../utils/dateUtils';
import { isSafeHttpUrl } from '../utils/storage';

interface OrganizerFormModalProps {
  isOpen: boolean;
  editingListing: Listing | null;
  defaultType: ListingType;
  onClose: () => void;
  onSubmit: (values: ListingFormValues, editingId: string | null) => void;
}

const CUSTOM_CATEGORY_VALUE = '__custom__';

function buildInitialValues(
  editingListing: Listing | null,
  defaultType: ListingType,
): ListingFormValues {
  if (editingListing) {
    return {
      type: editingListing.type,
      title: editingListing.title,
      description: editingListing.description,
      date: extractDatePart(editingListing.date),
      time: extractTimePart(editingListing.date),
      lastDate: editingListing.lastDate ? extractDatePart(editingListing.lastDate) : '',
      category: editingListing.category,
      location: editingListing.location,
      link: editingListing.link,
      organizer: editingListing.organizer,
      attendanceCount: String(editingListing.attendanceCount ?? 0),
      capacity:
        editingListing.capacity !== null ? String(editingListing.capacity) : '',
    };
  }

  return {
    type: defaultType,
    title: '',
    description: '',
    date: '',
    time: '',
    lastDate: '',
    category: CATEGORY_PRESETS[defaultType][0],
    location: '',
    link: '',
    organizer: '',
    attendanceCount: '0',
    capacity: '',
  };
}

export function OrganizerFormModal({
  isOpen,
  editingListing,
  defaultType,
  onClose,
  onSubmit,
}: OrganizerFormModalProps) {
  const [values, setValues] = useState<ListingFormValues>(() =>
    buildInitialValues(editingListing, defaultType),
  );
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const initial = buildInitialValues(editingListing, defaultType);
    setValues(initial);
    const presets = CATEGORY_PRESETS[initial.type];
    setUseCustomCategory(
      Boolean(initial.category) && !presets.includes(initial.category),
    );
    setErrors({});
    setSubmitAttempted(false);
  }, [isOpen, editingListing, defaultType]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const presets = CATEGORY_PRESETS[values.type];

  const updateField = <K extends keyof ListingFormValues>(
    field: K,
    value: ListingFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleTypeChange = (nextType: ListingType) => {
    const nextPresets = CATEGORY_PRESETS[nextType];
    setValues((prev) => ({
      ...prev,
      type: nextType,
      category: nextPresets.includes(prev.category)
        ? prev.category
        : nextPresets[0],
    }));
    setUseCustomCategory(false);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.type;
      delete next.category;
      delete next.location;
      return next;
    });
  };

  const validate = (form: ListingFormValues): ListingFormErrors => {
    const nextErrors: ListingFormErrors = {};

    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      nextErrors.title = 'Please enter a listing title.';
    } else if (cleanTitle.length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (cleanTitle.length > 120) {
      nextErrors.title = 'Title must be 120 characters or fewer.';
    }

    const cleanCategory = form.category.trim();
    if (!cleanCategory) {
      nextErrors.category = 'Please choose or enter a category.';
    } else if (cleanCategory.length > 40) {
      nextErrors.category = 'Category must be 40 characters or fewer.';
    }

    const combinedDate = combineDateAndTime(form.date, form.time);
    if (!form.date.trim()) {
      nextErrors.date = 'Please select a date.';
    } else if (!parseListingDate(combinedDate)) {
      nextErrors.date = 'Please enter a valid calendar date.';
    }

    if (form.type === 'event' && form.lastDate.trim()) {
      if (!parseListingDate(form.lastDate.trim())) {
        nextErrors.lastDate = 'Please enter a valid last date.';
      }
    }

    const cleanOrganizer = form.organizer.trim();
    if (!cleanOrganizer) {
      nextErrors.organizer = 'Please enter the organizer or department name.';
    } else if (cleanOrganizer.length < 2) {
      nextErrors.organizer = 'Organizer name must be at least 2 characters.';
    }

    if (form.type === 'event' && !form.location.trim()) {
      nextErrors.location = 'Please provide a location or room for this event.';
    }

    if (form.link.trim() && !isSafeHttpUrl(form.link)) {
      nextErrors.link =
        'Link must be a valid URL starting with https:// or http://.';
    }

    const rawAttendance = form.attendanceCount.trim();
    let parsedAttendance = 0;
    if (rawAttendance !== '') {
      if (!/^\d+$/.test(rawAttendance)) {
        nextErrors.attendanceCount = 'Attendance must be a whole number (0 or more).';
      } else {
        parsedAttendance = Number(rawAttendance);
      }
    }

    const rawCapacity = form.capacity.trim();
    if (rawCapacity !== '') {
      if (!/^\d+$/.test(rawCapacity) || Number(rawCapacity) < 1) {
        nextErrors.capacity = 'Capacity must be a whole number of at least 1.';
      } else if (!nextErrors.attendanceCount && Number(rawCapacity) < parsedAttendance) {
        nextErrors.capacity = 'Capacity cannot be less than current attendance.';
      }
    }

    const cleanDescription = form.description.trim();
    if (!cleanDescription) {
      nextErrors.description = 'Please enter a description.';
    } else if (cleanDescription.length < 10) {
      nextErrors.description =
        'Description must be at least 10 characters so students have clear context.';
    }

    return nextErrors;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);

    const validationErrors = validate(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit(values, editingListing ? editingListing.id : null);
  };

  const errorCount = Object.keys(errors).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="organizer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="organizer-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {editingListing ? 'Edit Listing' : 'Post Campus Listing'}
            </h2>
            <p className="text-xs text-slate-500">
              Publish an event, academic deadline, or career opportunity to Campus Hub.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col min-h-0 flex-1">
          <div className="px-6 py-5 overflow-y-auto space-y-5">
            {submitAttempted && errorCount > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
              >
                <AlertCircle
                  className="w-4 h-4 text-red-600 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium">
                    Please fix {errorCount} {errorCount === 1 ? 'field' : 'fields'} before saving.
                  </p>
                </div>
              </div>
            )}

            {/* Type Selector */}
            <fieldset className="space-y-1.5">
              <legend className="block text-sm font-medium text-slate-700">
                Listing Type <span className="text-red-600">*</span>
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(['event', 'deadline', 'opportunity'] as const).map((typeOption) => {
                  const active = values.type === typeOption;
                  return (
                    <button
                      key={typeOption}
                      type="button"
                      onClick={() => handleTypeChange(typeOption)}
                      aria-pressed={active}
                      className={`px-3 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {TYPE_LABELS[typeOption]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="listing-title"
                className="block text-sm font-medium text-slate-700"
              >
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="listing-title"
                type="text"
                value={values.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Spring Career & Internship Fair"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'listing-title-error' : undefined}
                className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  errors.title
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                    : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                }`}
              />
              {errors.title && (
                <p id="listing-title-error" className="text-xs text-red-600">
                  {errors.title}
                </p>
              )}
            </div>

            {/* Category & Organizer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="listing-category-select"
                  className="block text-sm font-medium text-slate-700"
                >
                  Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="listing-category-select"
                  value={useCustomCategory ? CUSTOM_CATEGORY_VALUE : values.category}
                  onChange={(e) => {
                    const selected = e.target.value;
                    if (selected === CUSTOM_CATEGORY_VALUE) {
                      setUseCustomCategory(true);
                      updateField('category', '');
                    } else {
                      setUseCustomCategory(false);
                      updateField('category', selected);
                    }
                  }}
                  aria-invalid={Boolean(errors.category)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 cursor-pointer"
                >
                  {presets.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                  <option value={CUSTOM_CATEGORY_VALUE}>Custom category...</option>
                </select>

                {useCustomCategory && (
                  <input
                    type="text"
                    aria-label="Custom category name"
                    value={values.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    placeholder="Enter custom category"
                    className={`mt-2 w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      errors.category
                        ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                        : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                    }`}
                  />
                )}
                {errors.category && (
                  <p className="text-xs text-red-600">{errors.category}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="listing-organizer"
                  className="block text-sm font-medium text-slate-700"
                >
                  Organizer or Department <span className="text-red-600">*</span>
                </label>
                <input
                  id="listing-organizer"
                  type="text"
                  value={values.organizer}
                  onChange={(e) => updateField('organizer', e.target.value)}
                  placeholder="e.g., Office of Career Services"
                  aria-invalid={Boolean(errors.organizer)}
                  aria-describedby={
                    errors.organizer ? 'listing-organizer-error' : undefined
                  }
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.organizer
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.organizer && (
                  <p id="listing-organizer-error" className="text-xs text-red-600">
                    {errors.organizer}
                  </p>
                )}
              </div>
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="listing-date"
                  className="block text-sm font-medium text-slate-700"
                >
                  Date <span className="text-red-600">*</span>
                </label>
                <input
                  id="listing-date"
                  type="date"
                  value={values.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={errors.date ? 'listing-date-error' : undefined}
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                    errors.date
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.date && (
                  <p id="listing-date-error" className="text-xs text-red-600">
                    {errors.date}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="listing-time"
                  className="block text-sm font-medium text-slate-700"
                >
                  Time <span className="text-xs font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="listing-time"
                  type="time"
                  value={values.time}
                  onChange={(e) => updateField('time', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
            </div>

            {values.type === 'event' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="listing-last-date"
                  className="block text-sm font-medium text-slate-700"
                >
                  Last Date to Participate{' '}
                  <span className="text-xs font-normal text-slate-500">
                    (optional · defaults to event date in Deadlines)
                  </span>
                </label>
                <input
                  id="listing-last-date"
                  type="date"
                  value={values.lastDate}
                  onChange={(e) => updateField('lastDate', e.target.value)}
                  aria-invalid={Boolean(errors.lastDate)}
                  aria-describedby={
                    errors.lastDate ? 'listing-last-date-error' : undefined
                  }
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                    errors.lastDate
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.lastDate && (
                  <p id="listing-last-date-error" className="text-xs text-red-600">
                    {errors.lastDate}
                  </p>
                )}
              </div>
            )}

            {/* Location & Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="listing-location"
                  className="block text-sm font-medium text-slate-700"
                >
                  Location{' '}
                  {values.type === 'event' ? (
                    <span className="text-red-600">*</span>
                  ) : (
                    <span className="text-xs font-normal text-slate-500">(optional)</span>
                  )}
                </label>
                <input
                  id="listing-location"
                  type="text"
                  value={values.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder={
                    values.type === 'event'
                      ? 'e.g., Student Union Room 204'
                      : 'e.g., Online Portal or Hall 101'
                  }
                  aria-invalid={Boolean(errors.location)}
                  aria-describedby={
                    errors.location ? 'listing-location-error' : undefined
                  }
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.location
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.location && (
                  <p id="listing-location-error" className="text-xs text-red-600">
                    {errors.location}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="listing-link"
                  className="block text-sm font-medium text-slate-700"
                >
                  {values.type === 'opportunity' ? 'Application Link' : 'Info / Portal Link'}{' '}
                  <span className="text-xs font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="listing-link"
                  type="url"
                  value={values.link}
                  onChange={(e) => updateField('link', e.target.value)}
                  placeholder="https://example.edu/details"
                  aria-invalid={Boolean(errors.link)}
                  aria-describedby={errors.link ? 'listing-link-error' : undefined}
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.link
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.link && (
                  <p id="listing-link-error" className="text-xs text-red-600">
                    {errors.link}
                  </p>
                )}
              </div>
            </div>

            {/* Attendance & Capacity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="listing-attendance"
                  className="block text-sm font-medium text-slate-700"
                >
                  Current Attendance{' '}
                  <span className="text-xs font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="listing-attendance"
                  type="number"
                  min={0}
                  step={1}
                  value={values.attendanceCount}
                  onChange={(e) => updateField('attendanceCount', e.target.value)}
                  placeholder="0"
                  aria-invalid={Boolean(errors.attendanceCount)}
                  aria-describedby={
                    errors.attendanceCount ? 'listing-attendance-error' : undefined
                  }
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                    errors.attendanceCount
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.attendanceCount && (
                  <p id="listing-attendance-error" className="text-xs text-red-600">
                    {errors.attendanceCount}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="listing-capacity"
                  className="block text-sm font-medium text-slate-700"
                >
                  Max Capacity{' '}
                  <span className="text-xs font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="listing-capacity"
                  type="number"
                  min={1}
                  step={1}
                  value={values.capacity}
                  onChange={(e) => updateField('capacity', e.target.value)}
                  placeholder="Unlimited"
                  aria-invalid={Boolean(errors.capacity)}
                  aria-describedby={
                    errors.capacity ? 'listing-capacity-error' : undefined
                  }
                  className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                    errors.capacity
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                      : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                  }`}
                />
                {errors.capacity && (
                  <p id="listing-capacity-error" className="text-xs text-red-600">
                    {errors.capacity}
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label
                htmlFor="listing-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description <span className="text-red-600">*</span>
              </label>
              <textarea
                id="listing-description"
                rows={4}
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Share eligibility, requirements, schedule highlights, or instructions for students..."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'listing-description-error' : undefined
                }
                className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-y ${
                  errors.description
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                    : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
                }`}
              />
              {errors.description && (
                <p id="listing-description-error" className="text-xs text-red-600">
                  {errors.description}
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              {editingListing ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
