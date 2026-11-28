import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "app.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    initSchema(_db);
    seedDb(_db);
  }
  return _db;
}

export function createInMemoryDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      photo_url TEXT NOT NULL,
      bio TEXT NOT NULL,
      city_or_college TEXT NOT NULL,
      interests TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS swipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      swiper_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('like','pass')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(swiper_id, target_id),
      FOREIGN KEY(swiper_id) REFERENCES profiles(id),
      FOREIGN KEY(target_id) REFERENCES profiles(id)
    );

    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_a TEXT NOT NULL,
      user_b TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_a, user_b),
      FOREIGN KEY(user_a) REFERENCES profiles(id),
      FOREIGN KEY(user_b) REFERENCES profiles(id),
      CHECK(user_a < user_b)
    );
  `);
}

// Photo URLs use randomuser.me: gender-matched portraits, each with a unique index.
// women/N and men/N accept N 0–99.
function w(n: number) { return `https://randomuser.me/api/portraits/women/${n}.jpg`; }
function m(n: number) { return `https://randomuser.me/api/portraits/men/${n}.jpg`; }

function seedDb(db: Database.Database) {
  // Idempotent: skip if already seeded
  const count = (db.prepare("SELECT COUNT(*) as n FROM profiles").get() as { n: number }).n;
  if (count > 0) return;

  const profiles = [
    // Logged-in user (male)
    { id: "me",  name: "Alex",      age: 25, photo_url: m(10), bio: "Coffee addict, hiker, and amateur chef. Looking for someone to explore the city with.",                                              city_or_college: "New York, NY",             interests: ["hiking", "cooking", "coffee", "travel"] },
    // Female profiles
    { id: "p1",  name: "Sophia",    age: 23, photo_url: w(1),  bio: "Art history major turned graphic designer. I paint on weekends and obsess over vintage fonts.",                                     city_or_college: "Brooklyn College",         interests: ["art", "design", "museums", "yoga"] },
    { id: "p3",  name: "Emma",      age: 24, photo_url: w(2),  bio: "Marine biology grad student. If you like the ocean, we'll get along great.",                                                        city_or_college: "UCLA",                     interests: ["ocean", "marine life", "surfing", "reading", "photography"] },
    { id: "p5",  name: "Olivia",    age: 22, photo_url: w(3),  bio: "Pre-med student who unwinds with pottery and obscure 80s movies.",                                                                  city_or_college: "Johns Hopkins University", interests: ["pottery", "films", "medicine", "yoga", "hiking"] },
    { id: "p7",  name: "Isabella",  age: 25, photo_url: w(4),  bio: "Travel writer who has visited 40 countries. Currently based in NYC but always planning the next trip.",                             city_or_college: "New York, NY",             interests: ["travel", "writing", "photography", "food"] },
    { id: "p9",  name: "Ava",       age: 23, photo_url: w(5),  bio: "Aspiring novelist working at a bookshop. Fluent in sarcasm and three languages.",                                                   city_or_college: "Columbia University",      interests: ["reading", "writing", "languages", "coffee", "theater"] },
    { id: "p11", name: "Mia",       age: 24, photo_url: w(6),  bio: "UX designer obsessed with accessibility. I teach free workshops on the weekends.",                                                  city_or_college: "Seattle, WA",             interests: ["design", "tech", "teaching", "cycling"] },
    { id: "p13", name: "Charlotte", age: 22, photo_url: w(7),  bio: "Film student making short docs about street food vendors in every city I visit.",                                                   city_or_college: "NYU Tisch",               interests: ["film", "food", "travel", "documentary"] },
    { id: "p15", name: "Amelia",    age: 25, photo_url: w(8),  bio: "Data scientist who moonlights as a flamenco dancer. I contain multitudes.",                                                         city_or_college: "Stanford University",      interests: ["data", "dancing", "tech", "travel", "wine"] },
    { id: "p17", name: "Luna",      age: 23, photo_url: w(9),  bio: "Astronomy PhD candidate. I look at stars for a living and have strong opinions about dark roast.",                                  city_or_college: "Caltech",                  interests: ["astronomy", "science", "coffee", "hiking", "sci-fi"] },
    { id: "p19", name: "Zoe",       age: 24, photo_url: w(11), bio: "Physical therapist who competes in amateur triathlons. Recovery days are sacred to me.",                                           city_or_college: "Portland, OR",            interests: ["triathlon", "fitness", "wellness", "cooking"] },
    { id: "p21", name: "Aria",      age: 25, photo_url: w(12), bio: "Behavioral economist studying happiness. I love escape rooms and hate elevator music.",                                             city_or_college: "Harvard University",       interests: ["economics", "psychology", "puzzles", "board games"] },
    { id: "p23", name: "Nora",      age: 22, photo_url: w(13), bio: "Theater actress and voice-over artist. I can do 12 accents and I'm always late to things.",                                        city_or_college: "NYU Tisch",               interests: ["theater", "acting", "music", "travel"] },
    { id: "p25", name: "Grace",     age: 24, photo_url: w(14), bio: "Social worker and community organizer. I spend weekends at farmers markets and protests.",                                          city_or_college: "Minneapolis, MN",         interests: ["social work", "community", "sustainability", "yoga"] },
    { id: "p27", name: "Chloe",     age: 23, photo_url: w(15), bio: "Chemistry PhD student with a passion for homemade hot sauce. Science is delicious.",                                               city_or_college: "University of Michigan",   interests: ["chemistry", "cooking", "hot sauce", "gaming"] },
    { id: "p29", name: "Ella",      age: 25, photo_url: w(16), bio: "Veterinarian who fosters rescue cats. Currently have three cats and no clean sweaters.",                                           city_or_college: "Nashville, TN",           interests: ["animals", "veterinary", "hiking", "country music"] },
    { id: "p31", name: "Scarlett",  age: 24, photo_url: w(17), bio: "Marine photographer diving in some of the world's most remote spots. The ocean is never boring.",                                  city_or_college: "Miami, FL",               interests: ["photography", "diving", "ocean", "travel"] },
    // Male profiles
    { id: "p2",  name: "Liam",      age: 27, photo_url: m(1),  bio: "Software engineer by day, rock climber by night. Dog dad to a golden retriever named Biscuit.",                                    city_or_college: "San Francisco, CA",        interests: ["climbing", "coding", "dogs", "camping"] },
    { id: "p4",  name: "Noah",      age: 26, photo_url: m(2),  bio: "Jazz musician and high school music teacher. I cook a mean risotto on Sundays.",                                                   city_or_college: "Chicago, IL",             interests: ["jazz", "music", "cooking", "teaching"] },
    { id: "p6",  name: "Mason",     age: 28, photo_url: m(3),  bio: "Startup founder, weekend cyclist. Probably overly passionate about cold brew.",                                                    city_or_college: "Austin, TX",              interests: ["startups", "cycling", "coffee", "podcasts"] },
    { id: "p8",  name: "Ethan",     age: 29, photo_url: m(4),  bio: "Architect with a love for brutalist buildings and minimalist living. Great at parallel parking.",                                   city_or_college: "Boston, MA",              interests: ["architecture", "design", "running", "cooking"] },
    { id: "p10", name: "James",     age: 26, photo_url: m(5),  bio: "Environmental lawyer who weekend-farms a small plot upstate. Very into kombucha.",                                                  city_or_college: "New York, NY",             interests: ["environment", "farming", "law", "hiking"] },
    { id: "p12", name: "Lucas",     age: 27, photo_url: m(6),  bio: "Pediatric nurse with a side hustle as a stand-up comedian. Life is better when you're laughing.",                                 city_or_college: "Philadelphia, PA",         interests: ["comedy", "nursing", "improv", "gaming"] },
    { id: "p14", name: "Benjamin",  age: 30, photo_url: m(7),  bio: "Marine vet turned personal trainer. I believe rest days are just as important as workout days.",                                   city_or_college: "San Diego, CA",           interests: ["fitness", "wellness", "surfing", "nutrition"] },
    { id: "p16", name: "Henry",     age: 28, photo_url: m(8),  bio: "Pastry chef at a Michelin-starred restaurant. I'll bring the desserts, you bring good conversation.",                              city_or_college: "Chicago, IL",             interests: ["baking", "cooking", "food", "wine", "cycling"] },
    { id: "p18", name: "Sebastian", age: 26, photo_url: m(9),  bio: "High school history teacher and pub quiz devotee. I know way too much about ancient Rome.",                                        city_or_college: "Denver, CO",              interests: ["history", "trivia", "teaching", "board games"] },
    { id: "p20", name: "Daniel",    age: 27, photo_url: m(11), bio: "Journalist covering climate change. Passionate about sustainable cities and electric bikes.",                                      city_or_college: "Washington, DC",          interests: ["journalism", "climate", "cycling", "politics"] },
    { id: "p22", name: "Owen",      age: 29, photo_url: m(12), bio: "Chef-owner of a small ramen shop. Dedicated to making the perfect broth — 18 hours minimum.",                                     city_or_college: "Los Angeles, CA",         interests: ["cooking", "food", "travel", "surfing"] },
    { id: "p24", name: "Leo",       age: 26, photo_url: m(13), bio: "Biotech researcher by day, vinyl collector by night. I have over 300 records and no regrets.",                                     city_or_college: "MIT",                     interests: ["biotech", "music", "vinyl", "running"] },
    { id: "p26", name: "Jack",      age: 28, photo_url: m(14), bio: "Sports journalist who has covered three Olympics. Currently obsessed with pickleball.",                                            city_or_college: "Atlanta, GA",             interests: ["sports", "writing", "pickleball", "travel"] },
    { id: "p28", name: "William",   age: 27, photo_url: m(15), bio: "Urban planner who thinks every city needs more bike lanes and green roofs.",                                                       city_or_college: "Portland, OR",            interests: ["urban planning", "cycling", "sustainability", "architecture"] },
    { id: "p30", name: "Aiden",     age: 26, photo_url: m(16), bio: "Craft brewer and homebrewer. I've made 60+ batches and only ruined a few.",                                                       city_or_college: "Denver, CO",              interests: ["brewing", "beer", "hiking", "board games"] },
    { id: "p32", name: "Carter",    age: 28, photo_url: m(17), bio: "High-school robotics coach and DIY electronics enthusiast. I build things that sometimes explode.",                               city_or_college: "Seattle, WA",             interests: ["robotics", "electronics", "teaching", "coding"] },
  ];

  const insertProfile = db.prepare(`
    INSERT OR IGNORE INTO profiles (id, name, age, photo_url, bio, city_or_college, interests)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of profiles) {
    insertProfile.run(
      p.id,
      p.name,
      p.age,
      p.photo_url,
      p.bio,
      p.city_or_college,
      JSON.stringify(p.interests)
    );
  }

  // Pre-existing likes on "me": 8 profiles have already liked me
  const preExistingLikers = ["p1", "p5", "p9", "p15", "p17", "p22", "p25", "p29"];
  const insertSwipe = db.prepare(`
    INSERT OR IGNORE INTO swipes (swiper_id, target_id, action)
    VALUES (?, 'me', 'like')
  `);
  for (const likerId of preExistingLikers) {
    insertSwipe.run(likerId);
  }

  // Pre-seed mutual matches so the Matches tab displays dummy data out of the box
  const initialMatches = ["p25", "p29"];
  const insertMySwipe = db.prepare(`
    INSERT OR IGNORE INTO swipes (swiper_id, target_id, action)
    VALUES ('me', ?, 'like')
  `);
  const insertMatch = db.prepare(`
    INSERT OR IGNORE INTO matches (user_a, user_b, created_at)
    VALUES (?, ?, datetime('now', '-2 days'))
  `);
  for (const targetId of initialMatches) {
    insertMySwipe.run(targetId);
    const [uA, uB] = ["me", targetId].sort();
    insertMatch.run(uA, uB);
  }
}
