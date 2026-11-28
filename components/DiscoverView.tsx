"use client";
import { useState } from "react";
import SwipeView from "./SwipeView";
import MatchesView from "./MatchesView";

type Tab = "swipe" | "matches";

export default function DiscoverView() {
  const [tab, setTab] = useState<Tab>("swipe");
  const [matchCount, setMatchCount] = useState<number | null>(null);

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="text-2xl font-bold text-white tracking-tight">
          <span className="text-rose-400">Coy</span>
        </h1>
        {/* Segmented control */}
        <div className="flex bg-gray-800 rounded-full p-0.5">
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
          <button
            onClick={() => setTab("matches")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all relative ${
              tab === "matches"
                ? "bg-rose-500 text-white shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Matches
            {matchCount !== null && matchCount > 0 && tab !== "matches" && (
              <span className="absolute -top-1 -right-1 bg-rose-400 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {matchCount > 9 ? "9+" : matchCount}
              </span>
            )}
          </button>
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
