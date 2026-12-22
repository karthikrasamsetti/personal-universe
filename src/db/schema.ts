import {
  pgTable,
  text,
  boolean,
  timestamp,
  integer,
  jsonb,
  serial,
  vector,
  index,
} from "drizzle-orm/pg-core";

// ==========================================
// Better Auth Tables (v1.7.30)
// ==========================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

// ==========================================
// Personal Universe Domain Tables
// ==========================================

export type VaultMetadata = {
  roleOrPosition?: string;
  origin?: string;
  keyStats?: Array<{ label: string; value: string }>;
  tags?: string[];
  accentColor?: string;
  imageFocus?: "top" | "center" | "contain";
  watchlist?: string[];
  gallery?: Array<{ url: string; caption?: string }>;
};

export const interestVaults = pgTable("interest_vaults", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(), // cricket | kabaddi | football | tollywood | politics | tech | local | custom
  entityType: text("entity_type").notNull(), // player | team | league | actor | movie | party | topic | city
  tagline: text("tagline").notNull().default(""),
  summary: text("summary").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  coverUrl: text("cover_url").notNull().default(""),
  nivritiStatus: text("nivriti_status").notNull().default("Active"), // Active | Retired Legend | Ongoing | Completed
  nivritiNotes: text("nivriti_notes").notNull().default(""), // Legacy, retirement, conclusion, or current status details
  newsQuery: text("news_query").notNull().default(""),
  metadata: jsonb("metadata").$type<VaultMetadata>().notNull().default({}),
  isPinned: boolean("is_pinned").notNull().default(true),
  isArchived: boolean("is_archived").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const timelineEvents = pgTable("timeline_events", {
  id: serial("id").primaryKey(),
  vaultId: text("vault_id")
    .notNull()
    .references(() => interestVaults.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  eraOrYear: text("era_or_year").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  description: text("description").notNull().default(""),
  milestoneType: text("milestone_type").notNull().default("milestone"), // debut | trophy | movie | era | record | nivriti | milestone
  imageUrl: text("image_url").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const journeyEntries = pgTable("journey_entries", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  chapter: text("chapter").notNull().default("latest"), // past | latest
  category: text("category").notNull().default("tech"), // career | tech | life | achievement | learning | travel
  dateLabel: text("date_label").notNull(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
  summary: text("summary").notNull().default(""),
  details: text("details").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type TeachingOutline = {
  targetAudience?: string;
  duration?: string;
  prerequisites?: string[];
  sections?: Array<{ heading: string; keyPoints: string[]; exampleIdea?: string }>;
  practiceTask?: string;
};

export const notesPosts = pgTable("notes_posts", {
  id: text("id").primaryKey(),
  title: text("title").notNull().default(""),
  content: text("content").notNull(),
  postType: text("post_type").notNull().default("note"), // note | learning | teaching | improvement | reaction | bookmark
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  imageUrl: text("image_url").notNull().default(""),
  linkedVaultId: text("linked_vault_id").references(() => interestVaults.id, {
    onDelete: "set null",
  }),
  teachingOutline: jsonb("teaching_outline").$type<TeachingOutline | null>(),
  aiSummary: text("ai_summary").notNull().default(""),
  isPinned: boolean("is_pinned").notNull().default(false),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const newsItems = pgTable("news_items", {
  id: text("id").primaryKey(),
  vaultId: text("vault_id").references(() => interestVaults.id, {
    onDelete: "cascade",
  }),
  category: text("category").notNull(),
  title: text("title").notNull(),
  source: text("source").notNull().default("Google News"),
  url: text("url").notNull().unique(),
  imageUrl: text("image_url").notNull().default(""),
  summary: text("summary").notNull().default(""),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});

export type BriefingHighlight = {
  category: string;
  title: string;
  takeaway: string;
};

export const dailyBriefings = pgTable("daily_briefings", {
  id: text("id").primaryKey(),
  briefingDate: text("briefing_date").notNull().unique(), // YYYY-MM-DD
  location: text("location").notNull().default("Kakinada, Andhra Pradesh"),
  headline: text("headline").notNull(),
  summaryMarkdown: text("summary_markdown").notNull(),
  highlights: jsonb("highlights").$type<BriefingHighlight[]>().notNull().default([]),
  teachingPrompt: text("teaching_prompt").notNull().default(""),
  improvementNudge: text("improvement_nudge").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const knowledgeVectors = pgTable(
  "knowledge_vectors",
  {
    id: text("id").primaryKey(),
    sourceType: text("source_type").notNull(), // vault | timeline | journey | post | news
    sourceId: text("source_id").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    embedding: vector("embedding", { dimensions: 1536 }).notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("knowledge_vectors_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    ),
  ]
);

export type PortfolioAppItem = {
  id: string;
  name: string;
  description: string;
  url: string;
  githubUrl: string;
  platform: string;
  stack: string[];
  status: string;
};

export type PortfolioExperienceItem = {
  id: string;
  role: string;
  company: string;
  period: string;
  highlights: string[];
};

export type PortfolioProfile = {
  headline: string;
  bio: string;
  location: string;
  githubUsername: string;
  linkedinUrl: string;
  resumeUrl: string;
  email: string;
  isPublicPortfolio: boolean;
  skills: string[];
  apps: PortfolioAppItem[];
  experience: PortfolioExperienceItem[];
  achievements: string[];
};

export type RecurringBillItem = {
  id: string;
  title: string;
  amount: number;
  category: string;
  entryType: "expense" | "saving";
};

export const userPreferences = pgTable("user_preferences", {
  id: text("id").primaryKey(), // "owner"
  displayName: text("display_name").notNull().default("Karthik"),
  defaultCity: text("default_city").notNull().default("Kakinada"),
  defaultRegion: text("default_region").notNull().default("Andhra Pradesh"),
  preferredModel: text("preferred_model").notNull().default("google/gemini-3.5-flash"),
  fastModel: text("fast_model").notNull().default("google/gemini-3.5-flash-lite"),
  themeMode: text("theme_mode").notNull().default("obsidian"), // obsidian | daylight | saffron | nothing
  aiEnabled: boolean("ai_enabled").notNull().default(true),
  aiDailyLimit: integer("ai_daily_limit").notNull().default(40),
  aiRequestsToday: integer("ai_requests_today").notNull().default(0),
  aiQuotaDate: text("ai_quota_date").notNull().default(""),
  targetWeightKg: text("target_weight_kg").notNull().default("72"),
  monthlyBudget: integer("monthly_budget").notNull().default(25000),
  categoryBudgets: jsonb("category_budgets").$type<Record<string, number>>(),
  recurringBills: jsonb("recurring_bills").$type<RecurringBillItem[]>(),
  webhookSecret: text("webhook_secret").notNull().default(""),
  vapidPublicKey: text("vapid_public_key").notNull().default(""),
  vapidPrivateKey: text("vapid_private_key").notNull().default(""),
  portfolioProfile: jsonb("portfolio_profile").$type<PortfolioProfile>(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const dailyHabits = pgTable("daily_habits", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("learning"), // learning | teaching | health | mindset | local
  targetNote: text("target_note").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const habitLogs = pgTable("habit_logs", {
  id: text("id").primaryKey(), // `${habitId}:${YYYY-MM-DD}`
  habitId: text("habit_id")
    .notNull()
    .references(() => dailyHabits.id, { onDelete: "cascade" }),
  logDate: text("log_date").notNull(), // YYYY-MM-DD
  completed: boolean("completed").notNull().default(true),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const watchlistItems = pgTable("watchlist_items", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  domain: text("domain").notNull().default("tollywood"), // tollywood | cricket | football | kabaddi | tech | book
  status: text("status").notNull().default("queued"), // queued | watching | completed
  rating: integer("rating"),
  releaseOrDate: text("release_or_date").notNull().default(""),
  notes: text("notes").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const jobListings = pgTable("job_listings", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull().default("Remote"),
  jobType: text("job_type").notNull().default("Full-time"),
  category: text("category").notNull().default("software"), // software | ai | india | remote
  salary: text("salary").notNull().default(""),
  url: text("url").notNull().unique(),
  source: text("source").notNull().default("Remotive"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  status: text("status").notNull().default("new"), // new | saved | applied | interview | archived
  notes: text("notes").notNull().default(""),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});

export const techArticles = pgTable("tech_articles", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull().unique(),
  source: text("source").notNull().default("Hacker News"),
  topic: text("topic").notNull().default("ai"), // ai | software | nextjs | agents
  summary: text("summary").notNull().default(""),
  score: integer("score").notNull().default(0),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  isBookmarked: boolean("is_bookmarked").notNull().default(false),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
});

export const countdownEvents = pgTable("countdown_events", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("cricket"), // tollywood | cricket | football | kabaddi | personal
  targetDate: text("target_date").notNull(), // YYYY-MM-DD
  venueOrNote: text("venue_or_note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const localSpots = pgTable("local_spots", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  area: text("area").notNull().default("Kakinada"),
  category: text("category").notNull().default("food"), // food | nature | hangout | civic | travel
  notes: text("notes").notNull().default(""),
  rating: integer("rating").notNull().default(5),
  visited: boolean("visited").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const healthLogs = pgTable("health_logs", {
  id: text("id").primaryKey(),
  logDate: text("log_date").notNull(), // YYYY-MM-DD
  weightKg: text("weight_kg").notNull().default(""),
  steps: integer("steps").notNull().default(0),
  waterLiters: text("water_liters").notNull().default(""),
  mood: integer("mood").notNull().default(4),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const expenseLogs = pgTable("expense_logs", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  amount: integer("amount").notNull(),
  category: text("category").notNull().default("food"), // food | travel | bills | shopping | health | investment | other
  entryType: text("entry_type").notNull().default("expense"), // expense | saving
  logDate: text("log_date").notNull(), // YYYY-MM-DD
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: text("id").primaryKey(),
  endpoint: text("endpoint").notNull().unique(),
  keys: jsonb("keys").$type<{ p256dh: string; auth: string }>().notNull(),
  userAgent: text("user_agent").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const dailyTasks = pgTable("daily_tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  domain: text("domain").notNull().default("office"), // office | personal
  priority: text("priority").notNull().default("normal"), // must | normal
  dueDate: text("due_date").notNull(), // YYYY-MM-DD (IST)
  note: text("note").notNull().default(""),
  completed: boolean("completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const dailyCheckins = pgTable("daily_checkins", {
  id: text("id").primaryKey(), // YYYY-MM-DD (IST)
  winNote: text("win_note").notNull().default(""),
  tomorrowFocus: text("tomorrow_focus").notNull().default(""),
  confidence: integer("confidence").notNull().default(3), // 1..5
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
