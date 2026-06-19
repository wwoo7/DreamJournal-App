// Idempotent schema setup, applied once at startup. The DDL mirrors
// drizzle/0000_*.sql — `npx drizzle-kit generate` from src/db/schema.ts stays the
// source of truth; re-sync this string when the schema changes. We inline the DDL
// (rather than importing the generated .sql) to avoid a babel-plugin dependency.
import { expoDb } from './client';

const DDL = `
CREATE TABLE IF NOT EXISTS dreams (
  id text PRIMARY KEY NOT NULL,
  created_at integer NOT NULL,
  recorded_at integer NOT NULL,
  title text DEFAULT '' NOT NULL,
  transcript text DEFAULT '' NOT NULL,
  summary text DEFAULT '' NOT NULL,
  audio_duration_sec integer DEFAULT 0 NOT NULL,
  language text DEFAULT 'auto' NOT NULL,
  status text DEFAULT 'ready' NOT NULL
);
CREATE TABLE IF NOT EXISTS tags (
  id text PRIMARY KEY NOT NULL,
  label text NOT NULL,
  category text NOT NULL,
  color_key text
);
CREATE UNIQUE INDEX IF NOT EXISTS tags_label_unique ON tags (label);
CREATE TABLE IF NOT EXISTS dream_tags (
  dream_id text NOT NULL,
  tag_id text NOT NULL,
  weight real DEFAULT 0.5 NOT NULL,
  PRIMARY KEY(dream_id, tag_id),
  FOREIGN KEY (dream_id) REFERENCES dreams(id) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON UPDATE no action ON DELETE cascade
);
CREATE TABLE IF NOT EXISTS memories (
  id text PRIMARY KEY NOT NULL,
  kind text NOT NULL,
  label text NOT NULL,
  summary text DEFAULT '' NOT NULL,
  confidence real DEFAULT 0 NOT NULL,
  first_seen_dream_id text,
  last_seen_dream_id text,
  occurrence_count integer DEFAULT 1 NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_sessions (
  id text PRIMARY KEY NOT NULL,
  created_at integer NOT NULL,
  title text DEFAULT '' NOT NULL,
  last_message_at integer NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id text PRIMARY KEY NOT NULL,
  session_id text NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  created_at integer NOT NULL,
  cited_dream_ids text DEFAULT '[]' NOT NULL,
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON UPDATE no action ON DELETE cascade
);
CREATE TABLE IF NOT EXISTS insights (
  id text PRIMARY KEY NOT NULL,
  kind text NOT NULL,
  period_start integer NOT NULL,
  period_end integer NOT NULL,
  body text DEFAULT '' NOT NULL,
  themes_json text DEFAULT '[]' NOT NULL,
  suggestion text DEFAULT '' NOT NULL,
  generated_at integer NOT NULL
);
`;

let applied = false;

export function runMigrations(): void {
  if (applied) return;
  expoDb.execSync(DDL);
  // Columns added after the initial schema (no-op if already present on fresh DBs).
  try {
    expoDb.execSync('ALTER TABLE dream_tags ADD COLUMN weight real DEFAULT 0.5 NOT NULL');
  } catch {
    // column already exists
  }
  applied = true;
}
