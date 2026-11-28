"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { PublicProfile } from "@/lib/swipeService";
import SwipeCard from "./SwipeCard";
import MatchOverlay from "./MatchOverlay";
import toast from "./Toast";

interface Props {
  onMatch: () => void;
  onViewMatches: () => void;
}

const PREFETCH_THRESHOLD = 3;
const DEFAULT_LIMIT = 10;

export default function SwipeView({ onMatch, onViewMatches }: Props) {
  const [cards, setCards] = useState<PublicProfile[]>([]);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [swiping, setSwiping] = useState(false);
  const [matchData, setMatchData] = useState<{ profile: PublicProfile } | null>(null);
  /**
   * exitDirection is lifted here so buttons and keyboard can trigger the same
   * fly-out animation as a drag.  SwipeCard watches this prop and starts the
   * animation; it calls onSwipe (→ handleSwipe) only after the animation
   * completes.  Resetting to null after each swipe lets the next card pick up
   * a fresh direction.
   */
  const [exitDirection, setExitDirection] = useState<"like" | "pass" | null>(null);
  const prefetching = useRef(false);

  const fetchFeed = useCallback(
    async (seenIds: Set<string>) => {
      try {
        const res = await fetch(`/api/feed?limit=${DEFAULT_LIMIT}`);
        if (!res.ok) throw new Error("Failed to load");
        const data: PublicProfile[] = await res.json();
        const fresh = data.filter((p) => !seenIds.has(p.id));
        return fresh;
      } catch {
        throw new Error("Could not load profiles");
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    setLoading(true);
    fetchFeed(new Set())
      .then((fresh) => {
        setCards(fresh);
        setSeen(new Set(fresh.map((p) => p.id)));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [fetchFeed]);

  // Prefetch when low
  const maybePrefetch = useCallback(
    async (currentCards: PublicProfile[], currentSeen: Set<string>) => {
      if (prefetching.current || currentCards.length > PREFETCH_THRESHOLD) return;
      prefetching.current = true;
      try {
        const fresh = await fetchFeed(currentSeen);
        if (fresh.length > 0) {
          setCards((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const truly = fresh.filter((p) => !existingIds.has(p.id));
            return [...prev, ...truly];
          });
          setSeen((prev) => {
            const next = new Set(prev);
            fresh.forEach((p) => next.add(p.id));
            return next;
          });
        }
      } finally {
        prefetching.current = false;
      }
    },
    [fetchFeed]
  );

  /**
   * Called by SwipeCard.onAnimationComplete — after the card has flown off
   * screen. At this point we know the direction and can POST to the API.
   */
  const handleSwipe = useCallback(
    async (profile: PublicProfile, action: "like" | "pass") => {
      if (swiping) return;
      setSwiping(true);
      setExitDirection(null); // reset for the next card

      // Optimistic remove
      setCards((prev) => prev.filter((p) => p.id !== profile.id));
      setSeen((prev) => new Set(prev).add(profile.id));

      try {
        const res = await fetch("/api/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetId: profile.id, action }),
        });
        if (!res.ok) throw new Error("Swipe failed");
        const data = await res.json();
        if (data.matched && data.match) {
          setMatchData({ profile: data.match.profile });
          onMatch();
        }
      } catch {
        // Restore card on failure
        setCards((prev) => [profile, ...prev]);
        toast("Couldn't record swipe. Try again.");
      } finally {
        setSwiping(false);
        setCards((current) => {
          maybePrefetch(current, seen);
          return current;
        });
      }
    },
    [swiping, onMatch, maybePrefetch, seen]
  );

  /**
   * Trigger an animated swipe from a button or keyboard event.
   * Sets exitDirection so SwipeCard plays the fly-out; handleSwipe is called
   * by onAnimationComplete, ensuring a single code path with no double-trigger.
   */
  const triggerExit = useCallback(
    (direction: "like" | "pass") => {
      if (swiping || cards.length === 0 || exitDirection) return;
      setExitDirection(direction);
    },
    [swiping, cards.length, exitDirection]
  );

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") triggerExit("pass");
      if (e.key === "ArrowRight") triggerExit("like");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [triggerExit]);

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) return <LoadingSkeleton />;
  if (error)
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
        <span className="text-5xl">😕</span>
        <p className="text-gray-300">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2 bg-rose-500 rounded-full text-white font-semibold"
        >
          Retry
        </button>
      </div>
    );

  if (cards.length === 0)
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
        <span className="text-6xl">🌟</span>
        <h2 className="text-xl font-bold text-white">You&apos;re all caught up!</h2>
        <p className="text-gray-400 text-sm">Check back later for more people.</p>
        <button
          onClick={onViewMatches}
          className="mt-2 px-6 py-2 bg-rose-500 rounded-full text-white font-semibold"
        >
          View Matches
        </button>
      </div>
    );

  return (
    <div className="flex flex-col h-full">
      {/* Card stack */}
      <div className="relative flex-1 flex items-center justify-center px-4">
        {/* Back card (depth hint) */}
        {cards.length >= 2 && (
          <div
            className="absolute inset-x-6 rounded-3xl overflow-hidden bg-gray-800 shadow-xl"
            style={{ top: "24px", bottom: "16px", transform: "scale(0.95)", zIndex: 0 }}
          />
        )}
        {/* Top card */}
        <div className="absolute inset-x-4 top-4 bottom-4" style={{ zIndex: 1 }}>
          <SwipeCard
            key={cards[0].id}
            profile={cards[0]}
            onSwipe={handleSwipe}
            disabled={swiping}
            exitDirection={exitDirection}
            preloadUrls={cards.slice(1, 3).map((c) => c.photo_url)}
          />
        </div>
      </div>

      {/* Button row (desktop/fallback) */}
      <div className="flex items-center justify-center gap-8 py-4">
        <button
          disabled={swiping}
          onClick={() => triggerExit("pass")}
          className="w-14 h-14 rounded-full border-2 border-gray-600 flex items-center justify-center text-2xl hover:border-red-400 hover:bg-red-500/10 transition disabled:opacity-40"
          aria-label="Pass"
        >
          ✕
        </button>
        <button
          disabled={swiping}
          onClick={() => triggerExit("like")}
          className="w-14 h-14 rounded-full border-2 border-gray-600 flex items-center justify-center text-2xl hover:border-green-400 hover:bg-green-500/10 transition disabled:opacity-40"
          aria-label="Like"
        >
          ❤️
        </button>
      </div>

      {/* Match overlay */}
      {matchData && (
        <MatchOverlay
          matchedProfile={matchData.profile}
          onKeepSwiping={() => setMatchData(null)}
          onViewMatches={() => {
            setMatchData(null);
            onViewMatches();
          }}
        />
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col h-full px-4 pt-4">
      <div className="flex-1 rounded-3xl bg-gray-800 animate-pulse" />
      <div className="flex justify-center gap-8 py-4">
        <div className="w-14 h-14 rounded-full bg-gray-800 animate-pulse" />
        <div className="w-14 h-14 rounded-full bg-gray-800 animate-pulse" />
      </div>
    </div>
  );
}
