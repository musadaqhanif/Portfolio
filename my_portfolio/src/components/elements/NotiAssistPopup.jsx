import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { RiCloseLine, RiExternalLinkLine, RiArrowRightLine } from 'react-icons/ri';

/*
 * One NotiAssist announcement per person.
 *
 * The flag lives in localStorage, so it survives closing the tab: a visitor
 * sees the popup once, on whatever page they land on, and never again — not
 * when they move on to /contact, and not when they come back next week.
 * Clearing site data or switching browser is what resets it.
 *
 * It is deliberately NOT shown on the NotiAssist case study itself; a visitor
 * already reading about the product does not need to be told it exists, and
 * the flag is left untouched there so the announcement is not silently spent.
 */
const STORAGE_KEY = 'notiassist-popup-seen';
const SUPPRESSED_PATHS = ['/portfolio/notiassist'];

/* Compared against the real URL, not router.pathname: the case study is served
   by the dynamic route /portfolio/[slug], so pathname never equals the slug.
   asPath carries the query string and a trailing slash, both of which are
   stripped here before the comparison. */
const isSuppressed = (asPath) => {
  const path = asPath.split(/[?#]/)[0].replace(/\/+$/, '');
  return SUPPRESSED_PATHS.includes(path);
};
const OPEN_DELAY_MS = 1600;

const NotiAssistPopup = () => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const closeButtonRef = useRef(null);
  const previouslyFocused = useRef(null);

  const close = useCallback(() => setIsOpen(false), []);

  // Decide once, on the landing page, whether this visitor gets the popup.
  useEffect(() => {
    if (isSuppressed(router.asPath)) return undefined;

    let seen = true;
    try {
      seen = window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      // Private mode or storage disabled: stay quiet rather than nagging on
      // every page view.
      return undefined;
    }
    if (seen) return undefined;

    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        /* best effort */
      }
      setIsOpen(true);
    }, OPEN_DELAY_MS);

    return () => window.clearTimeout(timer);
    // Runs once per mount. _app keeps this component mounted across client-side
    // route changes, so navigating within the site never re-arms the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close on Escape, lock the page behind the dialog, and move focus in and out.
  useEffect(() => {
    if (!isOpen) return undefined;

    previouslyFocused.current = document.activeElement;
    closeButtonRef.current?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm motion-safe:animate-fade-in"
        onClick={close}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notiassist-popup-title"
        aria-describedby="notiassist-popup-description"
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface shadow-lift motion-safe:animate-pop-in"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <RiCloseLine size={20} aria-hidden />
        </button>

        <div className="relative h-40 w-full sm:h-44">
          <Image
            src="/images/notiassist-cover.jpg"
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 28rem"
            className="object-cover"
            priority={false}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
        </div>

        <div className="p-5 sm:p-6">
          <p className="mb-2 inline-flex items-center rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-accent-text">
            New product
          </p>

          <h2
            id="notiassist-popup-title"
            className="text-xl font-semibold leading-snug text-text sm:text-2xl"
          >
            Meet NotiAssist
          </h2>

          <p id="notiassist-popup-description" className="mt-2 text-sm leading-relaxed text-muted">
            An Android app that turns the notifications that matter into repeating alarms,
            reply reminders and a private, searchable history.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <a
              href="https://www.notiassist.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Visit notiassist.com
              <RiExternalLinkLine size={16} aria-hidden />
            </a>

            <Link
              href="/portfolio/notiassist"
              onClick={close}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Read the case study
              <RiArrowRightLine size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotiAssistPopup;
