"use client";
import { motion, AnimatePresence } from "framer-motion";
import { PublicProfile } from "@/lib/swipeService";
import Image from "next/image";
import { useEffect, useState } from "react";

interface Props {
  matchedProfile: PublicProfile;
  onKeepSwiping: () => void;
  onViewMatches: () => void;
}

/** Simple canvas-based confetti burst */
function ConfettiCanvas() {
  useEffect(() => {
    const canvas = document.getElementById("confetti-canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#f43f5e", "#ec4899", "#fb7185", "#f9a8d4", "#fbbf24", "#34d399"];
    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      r: Math.random() * 8 + 4,
      d: Math.random() * 60 + 30,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 4 + 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.2,
    }));

    let frame: number;
    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const p of particles) {
        ctx!.save();
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.angle);
        ctx!.fillStyle = p.color;
        ctx!.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.5);
        ctx!.restore();
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > canvas!.height) {
          p.y = -10;
          p.x = Math.random() * canvas!.width;
        }
      }
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <canvas
      id="confetti-canvas"
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

export default function MatchOverlay({ matchedProfile, onKeepSwiping, onViewMatches }: Props) {
  const [visible, setVisible] = useState(true);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-b from-rose-900/95 to-gray-950/98 flex flex-col items-center justify-center z-50 overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <ConfettiCanvas />

          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            {/* Animated title */}
            <motion.h1
              className="text-5xl font-black text-white mb-2 drop-shadow-lg"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 300 }}
            >
              It&apos;s a Match! 💕
            </motion.h1>
            <motion.p
              className="text-gray-300 mb-8"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              You and <span className="text-rose-300 font-semibold">{matchedProfile.name}</span> liked each other!
            </motion.p>

            {/* Photos */}
            <motion.div
              className="flex gap-4 mb-10"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
            >
              {/* "Me" avatar placeholder */}
              <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-rose-400 shadow-xl">
                <div className="w-full h-full bg-gradient-to-br from-rose-400 to-pink-600 flex items-center justify-center text-4xl">
                  😊
                </div>
              </div>
              <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-rose-400 shadow-xl">
                <Image
                  src={matchedProfile.photo_url}
                  alt={matchedProfile.name}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            </motion.div>

            {/* Buttons */}
            <motion.div
              className="flex flex-col gap-3 w-full max-w-xs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
            >
              <button
                onClick={onViewMatches}
                className="w-full py-3 bg-white text-rose-600 font-bold rounded-full shadow-lg hover:bg-rose-50 transition"
              >
                View Matches
              </button>
              <button
                onClick={() => {
                  setVisible(false);
                  setTimeout(onKeepSwiping, 300);
                }}
                className="w-full py-3 border border-white/30 text-white font-semibold rounded-full hover:bg-white/10 transition"
              >
                Keep Swiping
              </button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
