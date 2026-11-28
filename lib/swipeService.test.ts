import { describe, it, expect, beforeEach } from "vitest";
import { createInMemoryDb } from "../lib/db";
import { getFeed, recordSwipe, getMatches } from "../lib/swipeService";
import Database from "better-sqlite3";

function seedTestDb(db: Database.Database) {
  // Insert a few test profiles
  const insert = db.prepare(
    `INSERT INTO profiles (id, name, age, photo_url, bio, city_or_college, interests)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insert.run("me", "Test Me", 25, "photo1.jpg", "bio me", "City A", '["a"]');
  insert.run("alice", "Alice", 24, "photo2.jpg", "bio alice", "City B", '["b","c"]');
  insert.run("bob", "Bob", 26, "photo3.jpg", "bio bob", "City C", '["d"]');
  insert.run("carol", "Carol", 22, "photo4.jpg", "bio carol", "City D", '["e","f"]');
  insert.run("dave", "Dave", 28, "photo5.jpg", "bio dave", "City E", '["g"]');
}

describe("swipeService", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createInMemoryDb();
    seedTestDb(db);
  });

  // ─── Feed tests ──────────────────────────────────────────────────────────

  it("feed excludes self", () => {
    const feed = getFeed(db, "me", 50);
    expect(feed.find((p) => p.id === "me")).toBeUndefined();
  });

  it("feed excludes already-swiped profiles", () => {
    // Me already swiped on alice
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('me','alice','like')").run();
    const feed = getFeed(db, "me", 50);
    expect(feed.find((p) => p.id === "alice")).toBeUndefined();
    // bob, carol, dave still in feed
    expect(feed.length).toBe(3);
  });

  it("feed payload never contains like-related fields", () => {
    const feed = getFeed(db, "me", 50);
    for (const p of feed) {
      expect(p).not.toHaveProperty("liked_me");
      expect(p).not.toHaveProperty("has_liked");
      expect(p).not.toHaveProperty("like_count");
      expect(Object.keys(p)).toEqual(
        expect.arrayContaining(["id", "name", "age", "photo_url", "bio", "city_or_college", "interests"])
      );
      // Ensure no extra keys
      const allowedKeys = new Set(["id", "name", "age", "photo_url", "bio", "city_or_college", "interests"]);
      for (const key of Object.keys(p)) {
        expect(allowedKeys.has(key)).toBe(true);
      }
    }
  });

  // ─── Swipe tests ─────────────────────────────────────────────────────────

  it("liking someone who hasn't liked me returns matched:false and no match row", () => {
    const result = recordSwipe(db, "me", "alice", "like");
    expect(result.matched).toBe(false);
    expect(result.match).toBeUndefined();
    const matchCount = (db.prepare("SELECT COUNT(*) as n FROM matches").get() as { n: number }).n;
    expect(matchCount).toBe(0);
  });

  it("liking someone who already liked me returns matched:true and exactly one match row", () => {
    // alice likes me first
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    const result = recordSwipe(db, "me", "alice", "like");
    expect(result.matched).toBe(true);
    expect(result.match).toBeDefined();
    expect(result.match!.profile.id).toBe("alice");
    const matchCount = (db.prepare("SELECT COUNT(*) as n FROM matches").get() as { n: number }).n;
    expect(matchCount).toBe(1);
  });

  it("passing someone who liked me creates no match", () => {
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('bob','me','like')").run();
    const result = recordSwipe(db, "me", "bob", "pass");
    expect(result.matched).toBe(false);
    const matchCount = (db.prepare("SELECT COUNT(*) as n FROM matches").get() as { n: number }).n;
    expect(matchCount).toBe(0);
  });

  it("passed profiles do not reappear in feed", () => {
    recordSwipe(db, "me", "carol", "pass");
    const feed = getFeed(db, "me", 50);
    expect(feed.find((p) => p.id === "carol")).toBeUndefined();
  });

  it("duplicate swipe on same target does not create duplicate swipes or matches", () => {
    // First swipe
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    recordSwipe(db, "me", "alice", "like");
    // Try again
    recordSwipe(db, "me", "alice", "like");
    const swipeCount = (
      db.prepare("SELECT COUNT(*) as n FROM swipes WHERE swiper_id='me' AND target_id='alice'").get() as { n: number }
    ).n;
    expect(swipeCount).toBe(1);
    const matchCount = (db.prepare("SELECT COUNT(*) as n FROM matches").get() as { n: number }).n;
    expect(matchCount).toBe(1);
  });

  it("swipe response for a non-match contains no info about other user's like", () => {
    // bob secretly likes me
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('bob','me','like')").run();
    // I pass on carol (who doesn't like me) — response must be identical regardless
    const result1 = recordSwipe(db, "me", "carol", "pass");
    // I pass on dave (who doesn't like me either)
    const result2 = recordSwipe(db, "me", "dave", "pass");
    expect(result1).toEqual({ matched: false });
    expect(result2).toEqual({ matched: false });
    // No profile info in either
    expect(result1).not.toHaveProperty("match");
    expect(result2).not.toHaveProperty("match");
  });

  // ─── Matches tests ───────────────────────────────────────────────────────

  it("getMatches returns only mutual matches", () => {
    // bob likes me; I like bob → match
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('bob','me','like')").run();
    recordSwipe(db, "me", "bob", "like");
    // carol likes me (one-sided) — must NOT appear in matches
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('carol','me','like')").run();

    const matches = getMatches(db, "me");
    expect(matches).toHaveLength(1);
    expect(matches[0].profile.id).toBe("bob");
  });

  it("getMatches never returns one-sided liker", () => {
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    const matches = getMatches(db, "me");
    expect(matches).toHaveLength(0);
  });

  it("matches persist — same match row not duplicated", () => {
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    recordSwipe(db, "me", "alice", "like");
    recordSwipe(db, "me", "alice", "like"); // duplicate
    const matches = getMatches(db, "me");
    expect(matches).toHaveLength(1);
  });

  // ─── Match-id fix tests ──────────────────────────────────────────────────

  it("match id returned on first like is a valid positive integer", () => {
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    const result = recordSwipe(db, "me", "alice", "like");
    expect(result.matched).toBe(true);
    expect(result.match).toBeDefined();
    expect(result.match!.id).toBeGreaterThan(0);
  });

  it("repeated like on already-matched profile returns the same match id (not 0)", () => {
    // Set up a mutual match
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('alice','me','like')").run();
    const first = recordSwipe(db, "me", "alice", "like");
    expect(first.matched).toBe(true);
    const firstId = first.match!.id;
    expect(firstId).toBeGreaterThan(0);

    // Swipe again — the INSERT OR IGNORE is a no-op; must return the same id
    const second = recordSwipe(db, "me", "alice", "like");
    expect(second.matched).toBe(true);
    expect(second.match).toBeDefined();
    // id must be the real row id, never 0
    expect(second.match!.id).toBeGreaterThan(0);
    expect(second.match!.id).toBe(firstId);
  });

  it("repeated like returns the matched profile correctly after a no-op INSERT", () => {
    db.prepare("INSERT INTO swipes (swiper_id, target_id, action) VALUES ('bob','me','like')").run();
    recordSwipe(db, "me", "bob", "like"); // creates match
    const repeat = recordSwipe(db, "me", "bob", "like"); // hits existing-swipe branch
    expect(repeat.matched).toBe(true);
    expect(repeat.match!.profile.id).toBe("bob");
  });
});
