// Drizzle schema — the on-device collections (expo-sqlite). Singular profile/prefs
// live in MMKV (src/store), and dream-chunk vectors live in op-sqlite (added with the
// Analysis/RAG screen). This file is pure drizzle-orm/sqlite-core (no native import),
// so it is safe to import from jest and from tailwind/codegen.
import { sql } from 'drizzle-orm';
import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const dreams = sqliteTable('dreams', {
  id: text('id').primaryKey(),
  createdAt: integer('created_at').notNull(),
  recordedAt: integer('recorded_at').notNull(),
  title: text('title').notNull().default(''),
  transcript: text('transcript').notNull().default(''),
  summary: text('summary').notNull().default(''),
  audioDurationSec: integer('audio_duration_sec').notNull().default(0),
  language: text('language', { enum: ['en', 'ko', 'auto'] })
    .notNull()
    .default('auto'),
  status: text('status', { enum: ['transcribing', 'enriching', 'ready', 'failed'] })
    .notNull()
    .default('ready'),
});

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  label: text('label').notNull().unique(),
  category: text('category', { enum: ['mood', 'theme'] }).notNull(),
  // Optional pin into the palette's topics/moods map; null → tagColor() hashes the label.
  colorKey: text('color_key'),
});

export const dreamTags = sqliteTable(
  'dream_tags',
  {
    dreamId: text('dream_id')
      .notNull()
      .references(() => dreams.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
    // LLM-assigned topic prominence 0–1 → drives the blob size/strength on Detail.
    weight: real('weight').notNull().default(0.5),
  },
  (t) => ({ pk: primaryKey({ columns: [t.dreamId, t.tagId] }) }),
);

export const memories = sqliteTable('memories', {
  id: text('id').primaryKey(),
  kind: text('kind', {
    enum: ['recurring_theme', 'symbol', 'person', 'place', 'emotion', 'preference'],
  }).notNull(),
  label: text('label').notNull(),
  summary: text('summary').notNull().default(''),
  confidence: real('confidence').notNull().default(0),
  firstSeenDreamId: text('first_seen_dream_id'),
  lastSeenDreamId: text('last_seen_dream_id'),
  occurrenceCount: integer('occurrence_count').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const chatSessions = sqliteTable('chat_sessions', {
  id: text('id').primaryKey(),
  createdAt: integer('created_at').notNull(),
  title: text('title').notNull().default(''),
  lastMessageAt: integer('last_message_at').notNull(),
});

export const chatMessages = sqliteTable('chat_messages', {
  id: text('id').primaryKey(),
  sessionId: text('session_id')
    .notNull()
    .references(() => chatSessions.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['user', 'assistant'] }).notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at').notNull(),
  citedDreamIds: text('cited_dream_ids', { mode: 'json' })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
});

export const insights = sqliteTable('insights', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(), // 'recent_topics' | …
  periodStart: integer('period_start').notNull(),
  periodEnd: integer('period_end').notNull(),
  body: text('body').notNull().default(''),
  themesJson: text('themes_json', { mode: 'json' })
    .$type<{ label: string; count: number }[]>()
    .notNull()
    .default(sql`'[]'`),
  suggestion: text('suggestion').notNull().default(''),
  generatedAt: integer('generated_at').notNull(),
});

// Inferred row types — the app's domain types come straight from the schema.
export type Dream = typeof dreams.$inferSelect;
export type NewDream = typeof dreams.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type Memory = typeof memories.$inferSelect;
export type NewMemory = typeof memories.$inferInsert;
export type ChatSession = typeof chatSessions.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type Insight = typeof insights.$inferSelect;
export type NewInsight = typeof insights.$inferInsert;
