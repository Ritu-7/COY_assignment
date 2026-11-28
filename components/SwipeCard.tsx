"use client";
import { motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";
import { PublicProfile } from "@/lib/swipeService";
import Image from "next/image";
import { useState, useEffect } from "react";

interface Props {
  profile: PublicProfile;
  onSwipe: (profile: PublicProfile, action: "like" | "pass") => void;
  disabled: boolean;
  /** When set by the parent, triggers the fly-out animation in that direction. */
  exitDirection?: "like" | "pass" | null;
}

const SWIPE_THRESHOLD = 120;
const VELOCITY_THRESHOLD = 500;

export default function SwipeCard({ profile, onSwipe, disabled, exitDirection }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-20, 0, 20]);
  const likeOpacity = useTransform(x, [20, 120], [0, 1]);
  const nopeOpacity = useTransform(x, [-120, -20], [1, 0]);
  const [exiting, setExiting] = useState<"like" | "pass" | null>(null);

  // When parent sets exitDirection, trigger the animation (guard against
  // double-triggers if already exiting from a drag).
  useEffect(() => {
    if (exitDirection && !exiting) {
      setExiting(exitDirection);
    }
  }, [exitDirection, exiting]);

  function triggerSwipe(direction: "like" | "pass") {
    if (disabled || exiting) return;
    setExiting(direction);
  }

  function handleDragEnd(_: unknown, info: { offset: { x: number }; velocity: { x: number } }) {
    if (disabled) return;
    const ox = info.offset.x;
    const vx = info.velocity.x;
    if (ox > SWIPE_THRESHOLD || vx > VELOCITY_THRESHOLD) {
      triggerSwipe("like");
    } else if (ox < -SWIPE_THRESHOLD || vx < -VELOCITY_THRESHOLD) {
      triggerSwipe("pass");
    }
  }

  return (
    <AnimatePresence>
      {!exiting ? (
        <motion.div
          key="card"
          className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl cursor-grab active:cursor-grabbing select-none"
          style={{ x, rotate }}
          drag={disabled ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.7}
          onDragEnd={handleDragEnd}
          whileTap={{ scale: 0.98 }}
        >
          {/* Photo */}
          <div className="absolute inset-0 bg-gray-800">
            <Image
              src={profile.photo_url}
              alt={profile.name}
              fill
              className="object-cover"
              sizes="448px"
              priority
              unoptimized
            />
          </div>

          {/* LIKE stamp */}
          <motion.div
            className="absolute top-10 left-6 border-4 border-green-400 text-green-400 font-black text-3xl px-4 py-1 rounded-xl rotate-[-20deg] pointer-events-none"
            style={{ opacity: likeOpacity }}
          >
            LIKE
          </motion.div>

          {/* NOPE stamp */}
          <motion.div
            className="absolute top-10 right-6 border-4 border-red-400 text-red-400 font-black text-3xl px-4 py-1 rounded-xl rotate-[20deg] pointer-events-none"
            style={{ opacity: nopeOpacity }}
          >
            NOPE
          </motion.div>

          {/* Info gradient */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 px-5 pb-5">
            <div className="flex items-end gap-2 mb-1">
              <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
              <span className="text-2xl font-semibold text-gray-300">{profile.age}</span>
            </div>
            <p className="text-sm text-rose-300 mb-2">📍 {profile.city_or_college}</p>
            <p className="text-sm text-gray-200 line-clamp-2 mb-3">{profile.bio}</p>
            <div className="flex flex-wrap gap-1.5">
              {profile.interests.map((interest) => (
                <span
                  key={interest}
                  className="text-xs bg-white/20 backdrop-blur text-white px-2.5 py-0.5 rounded-full"
                >
                  {interest}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="exiting"
          className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl"
          initial={{ x: 0, rotate: 0, opacity: 1 }}
          animate={{
            x: exiting === "like" ? 500 : -500,
            rotate: exiting === "like" ? 20 : -20,
            opacity: 0,
          }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onAnimationComplete={() => onSwipe(profile, exiting!)}
        >
          <div className="absolute inset-0 bg-gray-800">
            <Image
              src={profile.photo_url}
              alt={profile.name}
              fill
              className="object-cover"
              sizes="448px"
              unoptimized
            />
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 px-5 pb-5">
            <div className="flex items-end gap-2 mb-1">
              <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
              <span className="text-2xl font-semibold text-gray-300">{profile.age}</span>
            </div>
          </div>
          {/* Show final stamp */}
          {exiting === "like" && (
            <div className="absolute top-10 left-6 border-4 border-green-400 text-green-400 font-black text-3xl px-4 py-1 rounded-xl rotate-[-20deg]">
              LIKE
            </div>
          )}
          {exiting === "pass" && (
            <div className="absolute top-10 right-6 border-4 border-red-400 text-red-400 font-black text-3xl px-4 py-1 rounded-xl rotate-[20deg]">
              NOPE
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
