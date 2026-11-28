"use client";
import { useState } from "react";
import SwipeView from "./SwipeView";
import MatchesView from "./MatchesView";

type Tab = "swipe" | "matches";

export default function DiscoverView() {
  const [tab, setTab] = useState<Tab>("swipe");
  const [matchCount, setMatchCount] = useState<number | null>(null);

  return (
    <div className="flex flex-col h-full bg-gray-950 overflow-x-hidden">
      {/* Header — px-4 on both sides keeps content inside the viewport */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="text-2xl font-bold text-white tracking-tight">
          <span className="text-rose-400">Coy</span>
        </h1>
        {/* Segmented control — pr-2 gives the badge room to extend past the pill */}
        <div className="flex bg-gray-800 rounded-full p-0.5 pr-2">
          <button
            onClick={() => setTab("swipe")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              tab === "swipe"
                ? "bg-rose-500 text-white shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Swipe
          </button>
          {/* Wrapper gives the badge a non-clipping anchor */}
          <div className="relative">
            <button
              onClick={() => setTab("matches")}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                tab === "matches"
                  ? "bg-rose-500 text-white shadow"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Matches
            </button>
            {matchCount !== null && matchCount > 0 && tab !== "matches" && (
              <span className="absolute -top-1 -right-1 bg-rose-400 text-white text-xs rounded-full min-w-[1rem] h-4 px-1 flex items-center justify-center leading-none">
                {matchCount > 9 ? "9+" : matchCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {tab === "swipe" ? (
          <SwipeView
            onMatch={() => setMatchCount((n) => (n ?? 0) + 1)}
            onViewMatches={() => setTab("matches")}
          />
        ) : (
          <MatchesView onCountLoaded={setMatchCount} />
        )}
      </div>
    </div>
  );
}
