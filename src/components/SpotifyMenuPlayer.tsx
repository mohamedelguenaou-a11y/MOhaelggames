import { ExternalLink, Music2, Pause, Play, SkipForward } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

interface BackgroundTrack {
  id: string;
  label: string;
  shortLabel: string;
  audioUrl: string;
  spotifyUrl: string;
}

const PLAYLIST: BackgroundTrack[] = [
  {
    id: "worms",
    label: "Worms · Ashnikko (FC 24)",
    shortLabel: "Worms",
    audioUrl:
      "https://p.scdn.co/mp3-preview/7c401977ff2f5f1a2f391c3071b6d30f8ffddd0c",
    spotifyUrl: "https://open.spotify.com/track/5PlGxNgE62io6OBc1BsIaq",
  },
  {
    id: "9owa",
    label: "9OWA · Najm",
    shortLabel: "9OWA",
    audioUrl:
      "https://p.scdn.co/mp3-preview/9d6edc443ea45e54eea218b317d6a8da9ba44d0b",
    spotifyUrl: "https://open.spotify.com/track/3vWP59HuuZOgpsd834VKbt",
  },
  {
    id: "fc24-worlds",
    label: "The World's Biggest Paving Slab · FC 24",
    shortLabel: "FC 24 Worlds",
    audioUrl:
      "https://p.scdn.co/mp3-preview/b26f43cf9ad79b517f5e47d4ced630d950bde8a7",
    spotifyUrl: "https://open.spotify.com/track/0kRJ86TTyiuqTHWh2sHGAI",
  },
];

interface SpotifyMenuPlayerProps {
  inMenu: boolean;
  muted: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export function SpotifyMenuPlayer({ inMenu, muted }: SpotifyMenuPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inMenuRef = useRef(inMenu);
  const mutedRef = useRef(muted);
  const userPausedRef = useRef(false);
  const menusOnlyRef = useRef(false);
  const trackIdxRef = useRef(0);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);

  const [trackIdx, setTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [menusOnly, setMenusOnly] = useState(false);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });

  inMenuRef.current = inMenu;
  mutedRef.current = muted;
  userPausedRef.current = userPaused;
  menusOnlyRef.current = menusOnly;
  trackIdxRef.current = trackIdx;

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const shouldPlayNow = useCallback(() => {
    return (
      !mutedRef.current &&
      !userPausedRef.current &&
      (!menusOnlyRef.current || inMenuRef.current)
    );
  }, []);

  const syncPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = mutedRef.current;
    audio.volume = inMenuRef.current ? 0.62 : 0.36;

    if (shouldPlayNow()) {
      if (audio.paused && !audio.ended) {
        audio.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false)
        );
      }
    } else if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
    }
  }, [shouldPlayNow]);

  const loadAndPlayTrack = useCallback(
    (nextIndex: number, forcePlay = false) => {
      clearRetryTimer();
      const safeIndex =
        ((nextIndex % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
      const track = PLAYLIST[safeIndex];
      trackIdxRef.current = safeIndex;
      setTrackIdx(safeIndex);
      setProgress({ current: 0, duration: 0 });

      const audio = audioRef.current;
      if (!audio) return;

      audio.src = track.audioUrl;
      audio.load();
      audio.currentTime = 0;
      audio.muted = mutedRef.current;
      audio.volume = inMenuRef.current ? 0.62 : 0.36;

      if (forcePlay || shouldPlayNow()) {
        audio.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false)
        );
      }
    },
    [clearRetryTimer, shouldPlayNow]
  );

  useEffect(() => {
    const audio = new Audio(PLAYLIST[0].audioUrl);
    audio.loop = false;
    audio.preload = "auto";
    audio.volume = inMenuRef.current ? 0.62 : 0.36;
    audioRef.current = audio;

    const onPlay = () => {
      retryCountRef.current = 0;
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => {
      setProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    const onLoadedMetadata = () => {
      setProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    };
    // Strictly advance ONLY when the current song genuinely finishes playing to its end
    const onEnded = () => {
      clearRetryTimer();
      const durationValid =
        !Number.isFinite(audio.duration) ||
        audio.duration === 0 ||
        audio.currentTime >= Math.max(0, audio.duration - 0.6);
      if (!durationValid) return;

      retryCountRef.current = 0;
      const next = (trackIdxRef.current + 1) % PLAYLIST.length;
      loadAndPlayTrack(next, !mutedRef.current && !userPausedRef.current);
    };
    // Never prematurely skip on a transient buffer error; retry current track once first
    const onError = () => {
      if (!shouldPlayNow()) return;
      clearRetryTimer();
      if (retryCountRef.current < 1) {
        retryCountRef.current += 1;
        retryTimerRef.current = window.setTimeout(() => {
          if (shouldPlayNow()) {
            audio.load();
            audio.play().catch(() => {});
          }
        }, 1800);
        return;
      }
      if (retryCountRef.current < PLAYLIST.length) {
        retryCountRef.current += 1;
        retryTimerRef.current = window.setTimeout(() => {
          if (shouldPlayNow()) {
            const next = (trackIdxRef.current + 1) % PLAYLIST.length;
            loadAndPlayTrack(next, true);
          }
        }, 2000);
      }
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    syncPlayback();

    const onUserGesture = () => {
      syncPlayback();
    };

    window.addEventListener("pointerdown", onUserGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onUserGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchstart", onUserGesture, {
      capture: true,
      passive: true,
    });

    return () => {
      clearRetryTimer();
      window.removeEventListener("pointerdown", onUserGesture, { capture: true });
      window.removeEventListener("keydown", onUserGesture, { capture: true });
      window.removeEventListener("touchstart", onUserGesture, { capture: true });
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [clearRetryTimer, loadAndPlayTrack, shouldPlayNow, syncPlayback]);

  useEffect(() => {
    syncPlayback();
  }, [inMenu, muted, userPaused, menusOnly, syncPlayback]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying && !userPaused) {
      setUserPaused(true);
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
    } else {
      setUserPaused(false);
      userPausedRef.current = false;
      if (menusOnly && !inMenu) {
        setMenusOnly(false);
        menusOnlyRef.current = false;
      }
      audio.muted = muted;
      audio.volume = inMenu ? 0.62 : 0.36;
      audio.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false)
      );
    }
  };

  const handleNextTrack = () => {
    setUserPaused(false);
    userPausedRef.current = false;
    retryCountRef.current = 0;
    if (menusOnly && !inMenu) {
      setMenusOnly(false);
      menusOnlyRef.current = false;
    }
    const next = (trackIdxRef.current + 1) % PLAYLIST.length;
    loadAndPlayTrack(next, true);
  };

  const handleToggleScope = () => {
    setMenusOnly((prev) => {
      const next = !prev;
      menusOnlyRef.current = next;
      return next;
    });
  };

  const currentTrack = PLAYLIST[trackIdx];
  const pct =
    progress.duration > 0
      ? Math.min(100, (progress.current / progress.duration) * 100)
      : 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleTogglePlay}
        className="relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border border-white/12 bg-[#1A2820] px-3 py-1.5 font-semibold text-[#F3F7F4] hover:bg-[#223429] transition-colors cursor-pointer"
        title={`تشغيل أو إيقاف: ${currentTrack.label}`}
      >
        {isPlaying && !muted ? (
          <Pause className="h-3.5 w-3.5 text-[#1DB954]" aria-hidden="true" />
        ) : (
          <Play className="h-3.5 w-3.5 text-[#1DB954]" aria-hidden="true" />
        )}
        <Music2 className="h-3.5 w-3.5 text-[#1DB954]" aria-hidden="true" />
        <span>
          {isPlaying && !muted
            ? `${currentTrack.shortLabel} شغالة`
            : `تشغيل ${currentTrack.shortLabel}`}
        </span>
        {progress.duration > 0 && (
          <span
            dir="ltr"
            className="font-mono text-[10px] font-medium text-[#9FB2A7] tabular-nums"
          >
            {formatTime(progress.current)}/{formatTime(progress.duration)}
          </span>
        )}
        <span
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#1DB954] transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </button>

      <button
        type="button"
        onClick={handleNextTrack}
        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#152019] px-2.5 py-1.5 text-[11px] font-medium text-[#D2E0D8] hover:text-[#F3F7F4] hover:bg-[#1D2B22] transition-colors cursor-pointer"
        title="التبديل إلى الأغنية التالية في الدائرة (Worms → 9OWA → FC 24 Worlds)"
      >
        <SkipForward className="h-3.5 w-3.5 text-[#FFD23F]" aria-hidden="true" />
        <span>التالية</span>
      </button>

      <button
        type="button"
        onClick={handleToggleScope}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#152019] px-2.5 py-1.5 text-[11px] font-medium text-[#B8C7BE] hover:text-[#F3F7F4] hover:bg-[#1D2B22] transition-colors cursor-pointer"
      >
        <span>{menusOnly ? "في القوائم فقط" : "مستمرة دائماً"}</span>
      </button>

      <a
        href={currentTrack.spotifyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#152019] px-2.5 py-1.5 text-[11px] font-medium text-[#1DB954] hover:bg-[#1D2B22] transition-colors"
        title={`فتح ${currentTrack.label} على Spotify`}
      >
        <span>Spotify</span>
        <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}
