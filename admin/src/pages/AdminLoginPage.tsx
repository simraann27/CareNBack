import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Sun,
} from 'lucide-react';
import {
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AdminBrandMark } from '@/components/AdminBrandMark';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { authErrorMessage, signInWithEmail } from '@/lib/auth';
import { adminEnv } from '@/lib/env';
import { ADMIN_MEDIA } from '@/lib/media';
import { EDITORIAL_EASE } from '@/lib/motion';

const REMEMBERED_EMAIL_KEY = 'care-and-back-admin-last-email';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SCENES = [
  {
    id: 'desk',
    index: '01',
    label: 'Operations Desk',
    caption: 'Coordination & Itinerary Review',
    location: 'Delhi NCR · India',
    media: ADMIN_MEDIA.conciergeDesk,
  },
  {
    id: 'care',
    index: '02',
    label: 'Partner Network',
    caption: 'Credentialed Specialist Onboarding',
    location: 'New Delhi & Gurugram',
    media: ADMIN_MEDIA.heroConsultation,
  },
] as const;

function readRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function formatDeskClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const { theme, toggleTheme } = useTheme();
  const {
    session,
    sessionLoading,
    isAdmin,
    roleState,
    roleError,
    refreshRole,
    signOut,
  } = useAuth();

  const initialEmail = useMemo(() => readRememberedEmail(), []);
  const [email, setEmail] = useState(initialEmail);
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(Boolean(initialEmail));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const [activeScene, setActiveScene] = useState(0);
  const [now, setNow] = useState(() => new Date());

  const hasRedirectedRef = useRef(false);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Subtle pointer-reactive parallax on the photographic panel
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 24, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 24, mass: 0.6 });

  const requestedPath = (location.state as { from?: string } | null)?.from;
  const safeAdminTarget =
    requestedPath &&
    requestedPath !== '/' &&
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//') &&
    !requestedPath.startsWith('/login') &&
    !requestedPath.startsWith('/forgot-password') &&
    !requestedPath.startsWith('/reset-password')
      ? requestedPath
      : '/dashboard';

  // Live Delhi NCR & US Eastern desk clocks
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Redirect once verified as agency_admin
  useEffect(() => {
    if (
      hasRedirectedRef.current ||
      sessionLoading ||
      !session ||
      roleState !== 'ready'
    ) {
      return;
    }

    if (isAdmin) {
      hasRedirectedRef.current = true;
      navigate(safeAdminTarget, { replace: true });
    }
  }, [sessionLoading, session, roleState, isAdmin, safeAdminTarget, navigate]);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_PATTERN.test(trimmedEmail);
  const showEmailError = emailTouched && trimmedEmail.length > 0 && !isEmailValid;
  const canSubmit = !busy && !sessionLoading && isEmailValid && password.length > 0;

  const scene = SCENES[activeScene];
  const istTime = formatDeskClock(now, 'Asia/Kolkata');
  const estTime = formatDeskClock(now, 'America/New_York');

  function handleScenePointerMove(event: MouseEvent<HTMLElement>) {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(relX * -14);
    pointerY.set(relY * -10);
  }

  function handleScenePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  function handlePasswordKeyEvent(event: KeyboardEvent<HTMLInputElement>) {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailTouched(true);

    if (!isEmailValid) {
      setError('Enter a valid operator email address.');
      setErrorTick((v) => v + 1);
      emailInputRef.current?.focus();
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      setErrorTick((v) => v + 1);
      passwordInputRef.current?.focus();
      return;
    }

    setError(null);
    setBusy(true);

    try {
      const { error: authError } = await signInWithEmail(trimmedEmail, password);
      if (authError) throw authError;

      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }
    } catch (requestError) {
      setError(authErrorMessage(requestError));
      setErrorTick((v) => v + 1);
    } finally {
      setBusy(false);
    }
  }

  async function handleSwitchAccount() {
    setBusy(true);
    setError(null);
    await signOut();
    setPassword('');
    setBusy(false);
    window.setTimeout(() => emailInputRef.current?.focus(), 60);
  }

  const isCheckingExistingRole =
    !sessionLoading &&
    Boolean(session) &&
    (roleState === 'idle' || roleState === 'loading');

  const isSignedInNonAdmin =
    !sessionLoading && Boolean(session) && roleState === 'ready' && !isAdmin;

  const isRoleLookupFailed =
    !sessionLoading && Boolean(session) && roleState === 'error';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C2428] transition-colors duration-300 dark:bg-[#0B1319] dark:text-[#F4EFE6]">
      <div className="grid min-h-screen lg:grid-cols-12">
        {/* ── Left Editorial Photographic Canvas ── */}
        <aside
          aria-label="Care & Back operations showcase"
          onMouseMove={handleScenePointerMove}
          onMouseLeave={handleScenePointerLeave}
          className="relative hidden overflow-hidden bg-[#121C22] text-[#FAF7F2] lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:col-span-7"
        >
          {/* Full-bleed crossfading photography with subtle parallax */}
          <AnimatePresence mode="sync">
            <m.div
              key={scene.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1.06 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              style={prefersReducedMotion ? undefined : { x: smoothX, y: smoothY }}
              className="absolute inset-0"
            >
              <img
                src={scene.media.src}
                srcSet={scene.media.srcSet}
                sizes="(min-width: 1280px) 60vw, 50vw"
                width={scene.media.width}
                height={scene.media.height}
                alt={scene.media.alt}
                className="h-full w-full object-cover object-center"
              />
            </m.div>
          </AnimatePresence>

          {/* Editorial tonal scrim for guaranteed contrast without muddiness */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,22,27,0.68)_0%,rgba(14,22,27,0.22)_38%,rgba(14,22,27,0.52)_68%,rgba(12,19,24,0.9)_100%)]"
          />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between px-10 pt-9 xl:px-14 xl:pt-11">
            <AdminBrandMark inverted />
          </div>

          {/* Bottom Editorial Block: Scene Caption, Controls & Dual Desk Clocks */}
          <div className="relative z-10 px-10 pb-10 xl:px-14 xl:pb-12">
            <div className="max-w-lg">
              <AnimatePresence mode="wait">
                <m.div
                  key={scene.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.38, ease: EDITORIAL_EASE }}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E39D88]">
                    {scene.index} — {scene.label}
                  </p>
                  <h2 className="mt-3 font-serif text-[2.35rem] font-medium leading-[1.08] tracking-[-0.02em] text-[#FAF7F2] xl:text-[2.75rem]">
                    {scene.caption}
                  </h2>
                  <p className="mt-2.5 text-sm text-[#D6DCE0]">
                    {scene.location} · Private Medical Travel Operations
                  </p>
                </m.div>
              </AnimatePresence>
            </div>

            {/* Hairline divider + Live Desk Clocks + Scene Switcher */}
            <div className="mt-8 flex items-end justify-between gap-6 border-t border-white/18 pt-5">
              <div className="flex items-center gap-7">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B8C4CC]">
                    Delhi · IST
                  </p>
                  <p className="tabular-nums mt-0.5 font-serif text-xl font-medium text-[#FAF7F2]">
                    {istTime}
                  </p>
                </div>
                <div className="h-7 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B8C4CC]">
                    New York · ET
                  </p>
                  <p className="tabular-nums mt-0.5 font-serif text-xl font-medium text-[#FAF7F2]">
                    {estTime}
                  </p>
                </div>
              </div>

              {/* Minimal manual scene selector */}
              <div
                role="tablist"
                aria-label="Switch workspace photograph"
                className="flex items-center gap-2.5"
              >
                {SCENES.map((item, idx) => {
                  const selected = idx === activeScene;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`View ${item.label}`}
                      onClick={() => setActiveScene(idx)}
                      className="group flex cursor-pointer items-center gap-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E39D88]"
                    >
                      <span
                        className={`text-[11px] font-semibold tabular-nums transition-colors ${
                          selected
                            ? 'text-[#FAF7F2]'
                            : 'text-white/45 group-hover:text-white/80'
                        }`}
                      >
                        {item.index}
                      </span>
                      <span
                        className={`h-[2px] rounded-full transition-all duration-300 ${
                          selected
                            ? 'w-9 bg-[#E39D88]'
                            : 'w-4 bg-white/30 group-hover:bg-white/60'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* ── Right Authentication Canvas ── */}
        <main className="relative flex min-h-screen flex-col justify-between px-6 py-7 sm:px-10 sm:py-9 lg:col-span-6 lg:px-12 xl:col-span-5 xl:px-16">
          {/* Top Utility Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden">
              <AdminBrandMark />
            </div>
            <div className="hidden lg:flex lg:items-center lg:gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B35C43] dark:bg-[#DC8A72]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#667076] dark:text-[#96A5B0]">
                Internal Console
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light appearance'
                    : 'Switch to dark appearance'
                }
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E4DACB] bg-[#FDFBF7] text-[#3B454B] transition-colors hover:border-[#CFC1AE] hover:bg-[#F3EDE3] hover:text-[#1C2428] dark:border-white/12 dark:bg-[#121F29] dark:text-[#B9C5CD] dark:hover:border-white/25 dark:hover:bg-[#172835] dark:hover:text-[#F4EFE6]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile compact photo strip (keeps mobile crisp & atmospheric) */}
          <div className="relative mt-6 h-36 overflow-hidden rounded-xl lg:hidden sm:h-44">
            <img
              src={scene.media.src}
              srcSet={scene.media.srcSet}
              sizes="100vw"
              width={scene.media.width}
              height={scene.media.height}
              alt={scene.media.alt}
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(14,22,27,0.12)_0%,rgba(12,19,24,0.82)_100%)]"
            />
            <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E39D88]">
                  {scene.label}
                </p>
                <p className="font-serif text-lg font-medium leading-tight text-[#FAF7F2]">
                  {scene.caption}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#C5CFD6]">
                  IST
                </p>
                <p className="tabular-nums font-serif text-sm font-medium text-[#FAF7F2]">
                  {istTime}
                </p>
              </div>
            </div>
          </div>

          {/* Centered Form Column — directly on the warm paper canvas */}
          <div className="mx-auto my-8 w-full max-w-[392px] lg:my-0">
            <m.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
            >
              <header>
                <h1 className="font-serif text-[2.3rem] font-medium leading-[1.08] tracking-[-0.02em] text-[#1C2428] sm:text-[2.55rem] dark:text-[#F4EFE6]">
                  Operator sign in
                </h1>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#5C666C] dark:text-[#9FADB8]">
                  Access is restricted to provisioned Care &amp; Back staff.
                </p>
              </header>

              {/* Dynamic Status / Error Feedback with subtle shake on error */}
              <div className="mt-6 space-y-5">
                <AnimatePresence initial={false} mode="wait">
                  {error ? (
                    <m.div
                      key={`err-${errorTick}`}
                      role="alert"
                      aria-live="assertive"
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: -6 }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 1, x: [0, -5, 5, -3, 3, 0] }
                      }
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.36, ease: 'easeOut' }}
                      className="flex items-start gap-2.5 rounded-lg border border-[#B84A39]/30 bg-[#F9EAE6] px-3.5 py-3 text-[13px] leading-snug text-[#7D2C20] dark:border-[#DF8A7A]/30 dark:bg-[#2E1A18] dark:text-[#F4C4BC]"
                    >
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{error}</span>
                    </m.div>
                  ) : null}
                </AnimatePresence>

                {isCheckingExistingRole ? (
                  <div
                    role="status"
                    className="flex items-center gap-3 rounded-lg border border-[#E4DACB] bg-[#FDFBF7] px-4 py-3.5 text-sm text-[#4F595F] dark:border-white/12 dark:bg-[#121F29] dark:text-[#B4C0C8]"
                  >
                    <Loader2
                      className="h-4 w-4 shrink-0 animate-spin text-[#B35C43] dark:text-[#DC8A72]"
                      aria-hidden="true"
                    />
                    <span>Verifying operator role…</span>
                  </div>
                ) : null}

                {isRoleLookupFailed ? (
                  <div className="space-y-4 rounded-lg border border-[#E4DACB] bg-[#FDFBF7] p-5 dark:border-white/12 dark:bg-[#121F29]">
                    <p
                      role="alert"
                      className="text-sm leading-relaxed text-[#7D2C20] dark:text-[#F4C4BC]"
                    >
                      {`Session active, but permissions could not be verified. ${roleError ?? 'Please retry.'}`}
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={refreshRole}
                        className="cursor-pointer rounded-lg bg-[#B35C43] px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#9C4C35]"
                      >
                        Retry check
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSwitchAccount()}
                        disabled={busy}
                        className="cursor-pointer rounded-lg border border-[#D7CBB9] px-4 py-2 text-xs font-semibold text-[#1C2428] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : null}

                {isSignedInNonAdmin ? (
                  <div className="space-y-4 rounded-lg border border-[#B84A39]/25 bg-[#FDFBF7] p-5 dark:border-[#DF8A7A]/25 dark:bg-[#121F29]">
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-[#1C2428] dark:text-[#F4EFE6]">
                        Unauthorized account
                      </p>
                      <p className="text-[13px] leading-relaxed text-[#5C666C] dark:text-[#A9B7C2]">
                        {session?.user.email ? (
                          <>
                            <span className="font-medium text-[#1C2428] dark:text-[#F4EFE6]">
                              {session.user.email}
                            </span>{' '}
                            does not hold operator privileges.
                          </>
                        ) : (
                          'This account does not hold operator privileges.'
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleSwitchAccount()}
                        disabled={busy}
                        className="cursor-pointer rounded-lg bg-[#1C2428] px-4 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#2F3B41] disabled:opacity-60 dark:bg-[#E7DEC9] dark:text-[#10222E] dark:hover:bg-white"
                      >
                        {busy ? 'Signing out…' : 'Switch account'}
                      </button>
                      {adminEnv.publicSiteUrl ? (
                        <a
                          href={adminEnv.publicSiteUrl}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7CBB9] px-4 py-2.5 text-xs font-semibold text-[#1C2428] transition-colors hover:bg-[#F3EDE3] dark:border-white/15 dark:text-[#F4EFE6] dark:hover:bg-white/10"
                        >
                          <span>Public site</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    {/* Email Field */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="admin-login-email"
                          className="text-[12.5px] font-semibold tracking-[0.01em] text-[#283237] dark:text-[#E5DDD0]"
                        >
                          Work email
                        </label>
                        {emailTouched && isEmailValid ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E6B5E] dark:text-[#6BC4B3]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Valid</span>
                          </span>
                        ) : null}
                      </div>
                      <input
                        ref={emailInputRef}
                        id="admin-login-email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        inputMode="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        placeholder="name@careandback.com"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (error) setError(null);
                        }}
                        onBlur={() => setEmailTouched(true)}
                        disabled={busy || sessionLoading}
                        aria-invalid={showEmailError}
                        aria-describedby={
                          showEmailError ? 'admin-email-error' : undefined
                        }
                        className={`mt-1.5 block h-12 w-full rounded-lg border bg-[#FDFBF7] px-3.5 text-[14.5px] text-[#1C2428] placeholder:text-[#949DA2] transition-all duration-150 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#121F29] dark:text-[#F4EFE6] dark:placeholder:text-[#5F707D] ${
                          showEmailError
                            ? 'border-[#B84A39] focus:border-[#B84A39] focus:ring-3 focus:ring-[#B84A39]/15 dark:border-[#DF8A7A]'
                            : 'border-[#DDD2C1] hover:border-[#C7B8A2] focus:border-[#B35C43] focus:ring-3 focus:ring-[#B35C43]/15 dark:border-white/14 dark:hover:border-white/25 dark:focus:border-[#DC8A72] dark:focus:ring-[#DC8A72]/20'
                        }`}
                      />
                      {showEmailError ? (
                        <p
                          id="admin-email-error"
                          className="mt-1.5 text-xs text-[#9E3929] dark:text-[#F0ADA2]"
                        >
                          Enter a valid email address.
                        </p>
                      ) : null}
                    </div>

                    {/* Password Field */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="admin-login-password"
                          className="text-[12.5px] font-semibold tracking-[0.01em] text-[#283237] dark:text-[#E5DDD0]"
                        >
                          Password
                        </label>
                        <Link
                          to="/forgot-password"
                          className="text-[12px] font-medium text-[#B35C43] underline-offset-4 transition-colors hover:text-[#8E432E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:text-[#DC8A72] dark:hover:text-[#EBA692]"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="relative mt-1.5">
                        <input
                          ref={passwordInputRef}
                          id="admin-login-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          placeholder="Enter your password"
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            if (error) setError(null);
                          }}
                          onKeyDown={handlePasswordKeyEvent}
                          onKeyUp={handlePasswordKeyEvent}
                          onBlur={() => setCapsLockOn(false)}
                          disabled={busy || sessionLoading}
                          aria-describedby={
                            capsLockOn ? 'admin-capslock-notice' : undefined
                          }
                          className="block h-12 w-full rounded-lg border border-[#DDD2C1] bg-[#FDFBF7] pl-3.5 pr-11 text-[14.5px] text-[#1C2428] placeholder:text-[#949DA2] transition-all duration-150 hover:border-[#C7B8A2] focus:border-[#B35C43] focus:outline-none focus:ring-3 focus:ring-[#B35C43]/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/14 dark:bg-[#121F29] dark:text-[#F4EFE6] dark:placeholder:text-[#5F707D] dark:hover:border-white/25 dark:focus:border-[#DC8A72] dark:focus:ring-[#DC8A72]/20"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setShowPassword((prev) => !prev);
                            passwordInputRef.current?.focus();
                          }}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          aria-pressed={showPassword}
                          className="absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#6C767B] transition-colors hover:bg-[#F1EAE0] hover:text-[#1C2428] focus-visible:outline-2 focus-visible:outline-[#B35C43] dark:text-[#8E9EA9] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {capsLockOn ? (
                          <m.p
                            id="admin-capslock-notice"
                            role="status"
                            initial={{ opacity: 0, y: -3 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -3 }}
                            transition={{ duration: 0.16 }}
                            className="mt-1.5 text-[11.5px] font-medium text-[#9A6024] dark:text-[#E5B87B]"
                          >
                            Caps Lock is on.
                          </m.p>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    {/* Remember Email Option */}
                    <div className="flex items-center justify-between pt-0.5">
                      <label className="group inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-[#4E585E] dark:text-[#A6B4BE]">
                        <span className="relative inline-flex h-4.5 w-4.5 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={rememberEmail}
                            onChange={(event) =>
                              setRememberEmail(event.target.checked)
                            }
                            disabled={busy || sessionLoading}
                            className="peer h-4.5 w-4.5 cursor-pointer appearance-none rounded-[5px] border border-[#CBBDA9] bg-[#FDFBF7] transition-colors checked:border-[#1C2428] checked:bg-[#1C2428] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:border-white/22 dark:bg-[#121F29] dark:checked:border-[#E7DEC9] dark:checked:bg-[#E7DEC9]"
                          />
                          <Check
                            className="pointer-events-none absolute h-3 w-3 text-[#FAF7F2] opacity-0 transition-opacity peer-checked:opacity-100 dark:text-[#0B1319]"
                            strokeWidth={2.75}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="group-hover:text-[#1C2428] dark:group-hover:text-[#F4EFE6]">
                          Remember email on this device
                        </span>
                      </label>
                    </div>

                    {/* Primary Submit */}
                    <m.button
                      type="submit"
                      disabled={busy || sessionLoading}
                      whileTap={
                        prefersReducedMotion || !canSubmit
                          ? undefined
                          : { scale: 0.99 }
                      }
                      className="group relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1C2428] px-5 text-[14px] font-semibold tracking-[0.01em] text-[#FAF7F2] shadow-[0_1px_2px_rgba(18,28,34,0.12)] transition-all duration-200 hover:bg-[#B35C43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-[#E7DEC9] dark:text-[#10222E] dark:hover:bg-[#DC8A72] dark:hover:text-[#0B1319]"
                    >
                      {busy ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Signing in…</span>
                        </>
                      ) : (
                        <>
                          <span>Continue to workspace</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </m.button>
                  </form>
                )}
              </div>
            </m.div>
          </div>

          {/* Quiet Security & Origin Footer */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE1D4] pt-4 text-[11.5px] text-[#737C82] dark:border-white/10 dark:text-[#7D8E9B]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3 w-3 opacity-80" aria-hidden="true" />
              <span>Isolated admin session</span>
            </span>

            {adminEnv.publicSiteUrl ? (
              <a
                href={adminEnv.publicSiteUrl}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#545E64] transition-colors hover:text-[#1C2428] dark:text-[#98A7B3] dark:hover:text-[#F4EFE6]"
              >
                <span>Public website</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : (
              <span>Care &amp; Back Operations</span>
            )}
          </footer>
        </main>
      </div>
    </div>
  );
}
