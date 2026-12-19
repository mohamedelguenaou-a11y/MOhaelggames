import { RefObject, useCallback, useEffect, useState } from "react";

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "landscape-primary" | "any") => Promise<void>;
  unlock?: () => void;
};

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement || doc.webkitFullscreenElement || null;
}

async function lockLandscape(): Promise<void> {
  try {
    const orientation = screen.orientation as LockableOrientation | undefined;
    if (!orientation?.lock) return;
    await orientation.lock("landscape");
  } catch {
    // Orientation lock is unsupported or blocked on some browsers (e.g., iOS Safari / desktop)
  }
}

function unlockOrientation(): void {
  try {
    const orientation = screen.orientation as LockableOrientation | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore orientation unlock restrictions
  }
}

function isPortraitMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerHeight > window.innerWidth && window.innerWidth <= 920;
}

export function useGameFullscreen(ref: RefObject<HTMLElement | null>) {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(isPortraitMobileViewport);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;
  const isPortraitFullscreen = isFullscreen && isPortrait;

  useEffect(() => {
    const onFsChange = () => {
      const active = getFullscreenElement() === ref.current;
      setIsNativeFullscreen(active);
      setIsPortrait(isPortraitMobileViewport());
      if (!active) {
        unlockOrientation();
      }
      window.dispatchEvent(new Event("resize"));
    };

    const onViewportChange = () => {
      setIsPortrait(isPortraitMobileViewport());
    };

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
      if (getFullscreenElement() === null) {
        unlockOrientation();
      }
    };
  }, [ref]);

  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new Event("resize"));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPseudoFullscreen(false);
        unlockOrientation();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.dispatchEvent(new Event("resize"));
    };
  }, [isPseudoFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const el = ref.current as FullscreenElement | null;
    if (!el) return;

    const doc = document as FullscreenDocument;
    const fsEl = getFullscreenElement();

    if (fsEl === el || isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      try {
        if (fsEl === el) {
          if (doc.exitFullscreen) {
            await doc.exitFullscreen();
          } else if (doc.webkitExitFullscreen) {
            await doc.webkitExitFullscreen();
          }
        }
      } catch {
        // Ignore exitFullscreen errors
      }
      unlockOrientation();
      return;
    }

    let nativeEntered = false;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        nativeEntered = getFullscreenElement() === el;
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        nativeEntered = getFullscreenElement() === el;
      }
    } catch {
      nativeEntered = false;
    }

    if (nativeEntered) {
      setIsNativeFullscreen(true);
      await lockLandscape();
    } else {
      // Fallback for iOS Safari, mobile webviews, and restricted iframe contexts
      setIsPseudoFullscreen(true);
      await lockLandscape();
    }

    setIsPortrait(isPortraitMobileViewport());
    window.dispatchEvent(new Event("resize"));
  }, [ref, isPseudoFullscreen]);

  return {
    isFullscreen,
    isNativeFullscreen,
    isPseudoFullscreen,
    isPortraitFullscreen,
    toggleFullscreen,
  };
}
