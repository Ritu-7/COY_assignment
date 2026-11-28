"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { MatchRow } from "@/lib/swipeService";

interface Props {
  onCountLoaded: (count: number) => void;
}

export default function MatchesView({ onCountLoaded }: Props) {
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch("/api/matches")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load matches");
        return r.json() as Promise<MatchRow[]>;
      })
      .then((data) => {
        setMatches(data);
        onCountLoaded(data.length);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [onCountLoaded]);

  if (loading)
    return (
      <div className="grid grid-cols-2 gap-3 p-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-square rounded-2xl bg-gray-800 animate-pulse" />
        ))}
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
        <span className="text-4xl">😕</span>
        <p className="text-gray-400">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2 bg-rose-500 rounded-full text-white text-sm"
        >
          Retry
        </button>
      </div>
    );

  if (matches.length === 0)
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-6 text-center">
        <span className="text-5xl">💔</span>
        <h2 className="text-lg font-bold text-white">No matches yet</h2>
        <p className="text-gray-400 text-sm">Keep swiping — your first match is out there!</p>
      </div>
    );

  return (
    <div className="overflow-y-auto h-full scrollbar-dark">
      {/* pb-20 ensures the last row is not hidden behind the bottom tab bar */}
      <div className="grid grid-cols-2 gap-3 p-4 pb-20">
        {matches.map((m) => (
          <div
            key={m.matchId}
            className="relative aspect-square rounded-2xl overflow-hidden bg-gray-800 shadow-lg"
          >
            <Image
              src={m.profile.photo_url}
              alt={m.profile.name}
              fill
              className="object-cover"
              unoptimized
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
              <p className="text-sm font-bold text-white leading-tight">
                {m.profile.name}, {m.profile.age}
              </p>
              <p className="text-xs text-gray-300 truncate">{m.profile.city_or_college}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
