import Database from "better-sqlite3";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface PublicProfile {
  id: string;
  name: string;
  age: number;
  photo_url: string;
  bio: string;
  city_or_college: string;
  interests: string[]; // parsed from JSON
}

interface DbProfile {
  id: string;
  name: string;
  age: number;
  photo_url: string;
  bio: string;
  city_or_college: string;
  interests: string; // raw JSON string from DB
}

export interface MatchResult {
  matched: boolean;
  match?: {
    id: number;
    profile: PublicProfile;
  };
}

export interface MatchRow {
  matchId: number;
  matchedAt: string;
  profile: PublicProfile;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseProfile(row: DbProfile): PublicProfile {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photo_url: row.photo_url,
    bio: row.bio,
    city_or_college: row.city_or_college,
    interests: JSON.parse(row.interests) as string[],
  };
}

/**
 * Seeded shuffle (mulberry32 PRNG) so ordering is deterministic per user
 * but independent of who liked them. This prevents timing or positional
 * inference about who liked the user.
 */
function seededShuffle<T>(arr: T[], seed: string): T[] {
  // Convert seed string to a numeric hash
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  // mulberry32
  function rand() {
    h |= 0;
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// ─── Service Functions ────────────────────────────────────────────────────────

/**
 * GET /api/feed
 * Returns profiles the user (userId) has not swiped on, excluding self.
 * Order is a stable seeded shuffle — independent of who liked the user.
 */
export function getFeed(
  db: Database.Database,
  userId: string,
  limit = 10
): PublicProfile[] {
  const rows = db
    .prepare<[string, string]>(
      `SELECT p.id, p.name, p.age, p.photo_url, p.bio, p.city_or_college, p.interests
       FROM profiles p
       WHERE p.id != ?
         AND p.id NOT IN (
           SELECT target_id FROM swipes WHERE swiper_id = ?
         )`
    )
    .all(userId, userId) as DbProfile[];

  const shuffled = seededShuffle(rows, userId);
  return shuffled.slice(0, limit).map(parseProfile);
}

/**
 * POST /api/swipe
 * Records a swipe and creates a match if mutual.
 * Idempotent: returns existing result if already swiped (no duplicate).
 */
export function recordSwipe(
  db: Database.Database,
  swiperId: string,
  targetId: string,
  action: "like" | "pass"
): MatchResult {
  // Validate target exists
  const target = db
    .prepare<[string]>("SELECT id FROM profiles WHERE id = ?")
    .get(targetId) as { id: string } | undefined;
  if (!target) throw new Error("TARGET_NOT_FOUND");

  // No swiping yourself
  if (swiperId === targetId) throw new Error("SELF_SWIPE");

  // Check for existing swipe (idempotent)
  const existing = db
    .prepare<[string, string]>(
      "SELECT action FROM swipes WHERE swiper_id = ? AND target_id = ?"
    )
    .get(swiperId, targetId) as { action: string } | undefined;

  if (existing) {
    // Already swiped — return existing result without creating anything new
    if (existing.action === "like") {
      const userA = swiperId < targetId ? swiperId : targetId;
      const userB = swiperId < targetId ? targetId : swiperId;
      const existingMatch = db
        .prepare<[string, string, string]>(
          `SELECT m.id as matchId, p.id as pid, p.name, p.age, p.photo_url, p.bio, p.city_or_college, p.interests
           FROM matches m
           JOIN profiles p ON (p.id = CASE WHEN m.user_a = ? THEN m.user_b ELSE m.user_a END)
           WHERE m.user_a = ? AND m.user_b = ?`
        )
        .get(swiperId, userA, userB) as (DbProfile & { matchId: number; pid: string }) | undefined;

      if (existingMatch) {
        return {
          matched: true,
          match: { id: existingMatch.matchId, profile: parseProfile({ ...existingMatch, id: existingMatch.pid }) },
        };
      }
    }
    return { matched: false };
  }

  // Run everything in a transaction
  const result = db.transaction(() => {
    db.prepare<[string, string, string]>(
      "INSERT INTO swipes (swiper_id, target_id, action) VALUES (?, ?, ?)"
    ).run(swiperId, targetId, action);

    if (action !== "like") return { matched: false };

    // Check if the other person liked us
    const theyLikedUs = db
      .prepare<[string, string]>(
        "SELECT 1 FROM swipes WHERE swiper_id = ? AND target_id = ? AND action = 'like'"
      )
      .get(targetId, swiperId);

    if (!theyLikedUs) return { matched: false };

    // Create match with canonical ordering
    const userA = swiperId < targetId ? swiperId : targetId;
    const userB = swiperId < targetId ? targetId : swiperId;

    const matchResult = db
      .prepare<[string, string]>(
        "INSERT OR IGNORE INTO matches (user_a, user_b) VALUES (?, ?)"
      )
      .run(userA, userB);

    // `changes` is 0 when the UNIQUE constraint caused the INSERT to be ignored
    // (match row already exists).  `lastInsertRowid` is unreliable in that case
    // (SQLite returns the id of the last successful insert in the connection,
    // not 0), so we detect the no-op via `changes` and SELECT the real id.
    const matchId =
      matchResult.changes > 0
        ? (matchResult.lastInsertRowid as number)
        : (
            db
              .prepare<[string, string]>(
                "SELECT id FROM matches WHERE user_a = ? AND user_b = ?"
              )
              .get(userA, userB) as { id: number }
          ).id;

    const matchedProfile = db
      .prepare<[string]>(
        "SELECT id, name, age, photo_url, bio, city_or_college, interests FROM profiles WHERE id = ?"
      )
      .get(targetId) as DbProfile;

    return {
      matched: true,
      match: { id: matchId, profile: parseProfile(matchedProfile) },
    };
  })();

  return result as MatchResult;
}

/**
 * GET /api/matches
 * Returns all mutual matches for userId, newest first.
 * Never reveals one-sided likes.
 */
export function getMatches(
  db: Database.Database,
  userId: string
): MatchRow[] {
  const rows = db
    .prepare<[string, string, string]>(
      `SELECT m.id as matchId, m.created_at as matchedAt,
              p.id, p.name, p.age, p.photo_url, p.bio, p.city_or_college, p.interests
       FROM matches m
       JOIN profiles p ON p.id = CASE WHEN m.user_a = ? THEN m.user_b ELSE m.user_a END
       WHERE m.user_a = ? OR m.user_b = ?
       ORDER BY m.created_at DESC`
    )
    .all(userId, userId, userId) as (DbProfile & { matchId: number; matchedAt: string })[];

  return rows.map((row) => ({
    matchId: row.matchId,
    matchedAt: row.matchedAt,
    profile: parseProfile(row),
  }));
}
