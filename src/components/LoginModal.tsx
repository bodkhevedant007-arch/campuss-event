import { AlertCircle, GraduationCap, LogIn, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Listing, StudentUser } from '../types/campus';

interface LoginModalProps {
  isOpen: boolean;
  pendingListing: Listing | null;
  onClose: () => void;
  onLogin: (user: StudentUser) => void;
}

const DEMO_STUDENT: Omit<StudentUser, 'loggedInAt'> = {
  name: 'Maya Lin',
  email: 'maya.lin@university.edu',
  studentId: 'STU-2026-4108',
  major: 'Computer Science',
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function LoginModal({
  isOpen,
  pendingListing,
  onClose,
  onLogin,
}: LoginModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [major, setMajor] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
  }, [isOpen]);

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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: { name?: string; email?: string } = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Please enter a valid campus email address.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onLogin({
      name: name.trim(),
      email: email.trim(),
      studentId: studentId.trim() || 'STU-2026',
      major: major.trim() || 'Undergraduate',
      loggedInAt: new Date().toISOString(),
    });
  };

  const handleDemoLogin = () => {
    onLogin({
      ...DEMO_STUDENT,
      loggedInAt: new Date().toISOString(),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col"
      >
        <div className="h-1.5 w-full bg-blue-700" aria-hidden="true" />

        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-blue-50 border border-blue-200/80 text-blue-700 shrink-0"
              aria-hidden="true"
            >
              <GraduationCap className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="student-login-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Student Log In
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {pendingListing
                  ? 'Sign in with your campus profile to confirm participation.'
                  : 'Sign in to participate in campus events and opportunities.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close log in dialog"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {pendingListing && (
            <div className="px-3.5 py-2.5 bg-blue-50/70 border border-blue-200/80 rounded-lg text-xs text-slate-700">
              <span className="text-slate-500 block">Participating in:</span>
              <span className="font-display font-semibold text-slate-900">
                {pendingListing.title}
              </span>
            </div>
          )}

          {(errors.name || errors.email) && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Please check the required fields below.</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-name" className="block text-sm font-medium text-slate-700">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="login-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="e.g., Alex Rivera"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'login-name-error' : undefined}
              className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.name
                  ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                  : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
              }`}
            />
            {errors.name && (
              <p id="login-name-error" className="text-xs text-red-600">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Campus Email <span className="text-red-600">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="alex.rivera@university.edu"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-500 focus:border-red-600 focus:ring-red-600/15'
                  : 'border-slate-200 focus:border-blue-700 focus:ring-blue-700/15'
              }`}
            />
            {errors.email && (
              <p id="login-email-error" className="text-xs text-red-600">
                {errors.email}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="login-student-id"
                className="block text-sm font-medium text-slate-700"
              >
                Student ID <span className="text-xs font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="login-student-id"
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="STU-2026-4108"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono-tabular focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-major" className="block text-sm font-medium text-slate-700">
                Major <span className="text-xs font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="login-major"
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                placeholder="Computer Science"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>
                {pendingListing ? 'Log in & Participate' : 'Log in to Campus Hub'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Continue with Demo Student ({DEMO_STUDENT.name})
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
