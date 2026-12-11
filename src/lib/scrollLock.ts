import { useEffect } from 'react';

/**
 * Refcounted page-scroll lock.
 *
 * The naive `document.body.style.overflow = 'hidden'` + restore-in-cleanup pattern
 * strands the lock whenever a cleanup is skipped (React Fast Refresh, two dialogs
 * overlapping while `AnimatePresence` plays the exit animation, a crash inside the
 * modal tree). When that happens *nothing* on the page scrolls until a reload.
 *
 * - a counter, not a saved string, so overlapping dialogs can't unlock early
 * - the lock lives on `<html>` as a class, so a stale inline style can never stick
 * - `releaseScrollLock()` + `useScrollLockGuard()` self-heal a stranded lock
 */
const LOCK_CLASS = 'shuu-scroll-locked';

let lockCount = 0;

function applyLock(): void {
  document.documentElement.classList.add(LOCK_CLASS);
}

function clearLock(): void {
  document.documentElement.classList.remove(LOCK_CLASS);
  if (document.body.style.overflow === 'hidden') {
    document.body.style.removeProperty('overflow');
  }
}

export function lockScroll(): void {
  lockCount += 1;
  applyLock();
}

export function unlockScroll(): void {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) clearLock();
}

/** Force-release any lock, regardless of refcount. */
export function releaseScrollLock(): void {
  lockCount = 0;
  clearLock();
}

export function isScrollLocked(): boolean {
  return document.documentElement.classList.contains(LOCK_CLASS);
}

export function useScrollLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return () => unlockScroll();
  }, [active]);
}

/**
 * Safety net: while no dialog is mounted, the page must never be scroll-locked.
 * Runs on every dependency change, on tab visibility changes and on bfcache
 * restore, so a lock stranded by a hot reload or a skipped cleanup heals itself.
 */
export function useScrollLockGuard(): void {
  useEffect(() => {
    const check = (): void => {
      if (!document.querySelector('[role="dialog"]')) {
        releaseScrollLock();
      }
    };

    check();
    const timer = window.setTimeout(check, 300);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  });
}
