import { Megaphone, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { CampusNotice, NoticeCategory } from '../types/campus';

interface CampusNoticeBoardProps {
  notices: CampusNotice[];
  onAddNotice: (notice: Omit<CampusNotice, 'id' | 'createdAt'>) => void;
  onDeleteNotice: (id: string) => void;
}

const NOTICE_CATEGORIES: NoticeCategory[] = [
  'Library',
  'Transit',
  'Operations',
  'Health',
  'General',
];

const NOTICE_CATEGORY_COLOR: Record<NoticeCategory, string> = {
  Library: 'text-indigo-700',
  Transit: 'text-blue-700',
  Operations: 'text-amber-700',
  Health: 'text-rose-700',
  General: 'text-teal-700',
};

export function CampusNoticeBoard({
  notices,
  onAddNotice,
  onDeleteNotice,
}: CampusNoticeBoardProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('General');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError('Notice title must be at least 3 characters.');
      return;
    }
    if (department.trim().length < 2) {
      setError('Please enter the issuing department or office.');
      return;
    }
    if (body.trim().length < 8) {
      setError('Notice details must be at least 8 characters.');
      return;
    }

    onAddNotice({
      title: title.trim(),
      department: department.trim(),
      category,
      body: body.trim(),
    });

    setTitle('');
    setDepartment('');
    setCategory('General');
    setBody('');
    setError(null);
    setShowForm(false);
  };

  return (
    <section
      aria-labelledby="notice-board-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col shadow-xs"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
      />
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-amber-50 to-orange-100 border border-amber-200 text-amber-700 shrink-0"
            aria-hidden="true"
          >
            <Megaphone className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="notice-board-heading"
              className="font-display text-base font-semibold text-slate-900"
            >
              Campus Notice Board
            </h2>
            <p className="text-xs text-slate-500">
              Operations, transit, and library updates
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError(null);
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Post Notice</span>
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSubmit}
            noValidate
            className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-3"
          >
            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
              >
                {error}
              </p>
            )}

            <div className="space-y-1">
              <label htmlFor="notice-title" className="block text-xs font-medium text-slate-700">
                Headline
              </label>
              <input
                id="notice-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., North Quad Dining Closed for Maintenance"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="notice-category"
                  className="block text-xs font-medium text-slate-700"
                >
                  Topic
                </label>
                <select
                  id="notice-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NoticeCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 cursor-pointer"
                >
                  {NOTICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="notice-dept" className="block text-xs font-medium text-slate-700">
                  Issuing Office
                </label>
                <input
                  id="notice-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Campus Facilities"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="notice-body" className="block text-xs font-medium text-slate-700">
                Notice Details
              </label>
              <textarea
                id="notice-body"
                rows={2}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share timing, affected buildings, or student instructions..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700 resize-y"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Publish Notice
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {notices.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">No active campus notices</p>
          <p className="text-xs text-slate-600">
            Organizers can post library hours, transit updates, or campus alerts here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200">
          <AnimatePresence initial={false}>
            {notices.map((notice) => (
              <motion.li
                key={notice.id}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="px-6 py-4 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                      <span
                        className={`font-semibold ${
                          NOTICE_CATEGORY_COLOR[notice.category] ?? 'text-amber-700'
                        }`}
                      >
                        {notice.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.department}</span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      {notice.title}
                    </h3>
                  </div>

                  {confirmDeleteId === notice.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNotice(notice.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(notice.id)}
                      aria-label={`Remove notice ${notice.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                  {notice.body}
                </p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
