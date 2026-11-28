"use client";
import { useEffect, useRef } from "react";

/**
 * Integrates an ephemeral overlay (drawer, zoom modal, help modal) with the browser Back button.
 *
 * - When `isOpen` transitions to `true`, pushes a lightweight `#<overlayId>` hash entry
 *   onto `window.history` (preserving Next.js history state).
 * - When the user presses the browser Back button, `popstate` closes the overlay via `onClose`
 *   without leaving the current route.
 * - When the user closes the overlay via UI (button/backdrop), pops the pushed hash entry
 *   so the browser history stays clean.
 */
export function useOverlayBack(
  overlayId: string,
  isOpen: boolean,
  onClose: () => void,
  onAfterPop?: () => void
) {
  const hash = `#${overlayId}`;
  const hasPushedRef = useRef(false);
  const closedByPopstateRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onAfterPopRef = useRef(onAfterPop);

  onCloseRef.current = onClose;
  onAfterPopRef.current = onAfterPop;

  // Clean up stale hash on initial mount (e.g. if user reloaded while overlay hash was in URL)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isOpen && window.location.hash === hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      );
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isOpen) {
      closedByPopstateRef.current = false;

      if (!hasPushedRef.current && window.location.hash !== hash) {
        const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
        window.history.pushState(
          { ...(window.history.state || {}), __overlayId: overlayId },
          "",
          nextUrl
        );
        hasPushedRef.current = true;
      }

      const handlePopState = () => {
        if (window.location.hash !== hash && hasPushedRef.current) {
          hasPushedRef.current = false;
          closedByPopstateRef.current = true;
          onCloseRef.current();
          onAfterPopRef.current?.();
        }
      };

      window.addEventListener("popstate", handlePopState);
      return () => {
        window.removeEventListener("popstate", handlePopState);
      };
    } else if (hasPushedRef.current) {
      hasPushedRef.current = false;

      if (!closedByPopstateRef.current && window.location.hash === hash) {
        const handleBackComplete = () => {
          window.removeEventListener("popstate", handleBackComplete);
          onAfterPopRef.current?.();
        };
        window.addEventListener("popstate", handleBackComplete);
        window.history.back();
      }
    }
  }, [isOpen, hash, overlayId]);

  // If component unmounts while its overlay hash is still active, clean it up without navigating away
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && hasPushedRef.current && window.location.hash === hash) {
        hasPushedRef.current = false;
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname + window.location.search
        );
      }
    };
  }, [hash]);
}
