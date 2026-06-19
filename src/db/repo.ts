// Thin repository over the Drizzle client. Read selectors are used by screens
// (often via useLiveQuery on the same builders) and the write helpers by the demo
// seed + CRUD flows. Native (imports the db) — not imported from jest.
import { and, desc, eq, gte, inArray } from 'drizzle-orm';

import { db } from './client';
import {
  chatMessages,
  chatSessions,
  dreamTags,
  dreams,
  insights,
  memories,
  tags,
  type Insight,
  type Memory,
  type NewDream,
  type NewInsight,
  type NewMemory,
  type Tag,
} from './schema';

// ── Reactive query builders (pass straight to useLiveQuery) ───────────────────
export const dreamsByRecentQuery = () => db.select().from(dreams).orderBy(desc(dreams.recordedAt));

export const latestInsightQuery = (kind: string) =>
  db.select().from(insights).where(eq(insights.kind, kind)).orderBy(desc(insights.generatedAt)).limit(1);

/** All cached insight reports, newest first (Analysis → reports surface). */
export const insightsByRecentQuery = () =>
  db.select().from(insights).orderBy(desc(insights.generatedAt));

// Most-recently formed/reinforced memory first — seeds the chat greeting so it tracks the
// latest dreams instead of fixating on the single highest-confidence (usually first) memory.
export const recentMemoriesQuery = () =>
  db.select().from(memories).orderBy(desc(memories.updatedAt), desc(memories.confidence));

/** Chat sessions, most-recently-active first (Analysis → history). */
export const chatSessionsByRecentQuery = () =>
  db.select().from(chatSessions).orderBy(desc(chatSessions.lastMessageAt));

/** Messages of one session in send order (the conversation transcript). */
export const messagesForSessionQuery = (sessionId: string) =>
  db.select().from(chatMessages).where(eq(chatMessages.sessionId, sessionId)).orderBy(chatMessages.createdAt);

/** Dreams carrying a tag with this exact label (the topic sheet), newest first. */
export const dreamsByTagLabelQuery = (label: string) =>
  db
    .select({ dream: dreams })
    .from(dreamTags)
    .innerJoin(tags, eq(dreamTags.tagId, tags.id))
    .innerJoin(dreams, eq(dreamTags.dreamId, dreams.id))
    .where(eq(tags.label, label))
    .orderBy(desc(dreams.recordedAt));

// ── Async reads ───────────────────────────────────────────────────────────────
export async function listDreams() {
  return db.select().from(dreams).orderBy(desc(dreams.recordedAt));
}

export async function dreamCount() {
  return (await db.select({ id: dreams.id }).from(dreams)).length;
}

export async function tagsForDream(dreamId: string, category?: 'mood' | 'theme'): Promise<Tag[]> {
  const where = category
    ? and(eq(dreamTags.dreamId, dreamId), eq(tags.category, category))
    : eq(dreamTags.dreamId, dreamId);
  const rows = await db
    .select({ tag: tags })
    .from(dreamTags)
    .innerJoin(tags, eq(dreamTags.tagId, tags.id))
    .where(where);
  return rows.map((r) => r.tag);
}

/** mood tags grouped by dream id — one query for a whole list of cards. */
export async function moodTagsByDream(): Promise<Record<string, Tag[]>> {
  const rows = await db
    .select({ dreamId: dreamTags.dreamId, tag: tags })
    .from(dreamTags)
    .innerJoin(tags, eq(dreamTags.tagId, tags.id))
    .where(eq(tags.category, 'mood'));
  const map: Record<string, Tag[]> = {};
  for (const r of rows) (map[r.dreamId] ??= []).push(r.tag);
  return map;
}

// ── Writes (seed + CRUD) ──────────────────────────────────────────────────────
export async function insertDream(d: NewDream) {
  await db.insert(dreams).values(d);
}

/** Insert a tag by stable label (idempotent), returning the row. */
export async function upsertTag(t: {
  id: string;
  label: string;
  category: 'mood' | 'theme';
  colorKey?: string | null;
}): Promise<Tag> {
  await db.insert(tags).values(t).onConflictDoNothing({ target: tags.label });
  return (await db.select().from(tags).where(eq(tags.label, t.label)).limit(1))[0];
}

export async function linkDreamTag(dreamId: string, tagId: string, weight = 0.5) {
  await db.insert(dreamTags).values({ dreamId, tagId, weight }).onConflictDoNothing();
}

export async function insertMemory(m: NewMemory) {
  await db.insert(memories).values(m);
}

/** Existing memory with this exact label, or null — the merge key (engines/memory). */
export async function memoryByLabel(label: string): Promise<Memory | null> {
  return (await db.select().from(memories).where(eq(memories.label, label)).limit(1))[0] ?? null;
}

export async function updateMemory(id: string, patch: Partial<NewMemory>) {
  await db.update(memories).set(patch).where(eq(memories.id, id));
}

export async function insertInsight(i: NewInsight) {
  await db.insert(insights).values(i);
}

/** Dreams recorded at/after `since`, newest first — the insight window. */
export async function dreamsSince(since: number) {
  return db.select().from(dreams).where(gte(dreams.recordedAt, since)).orderBy(desc(dreams.recordedAt));
}

/** Theme-tag labels for the given dreams — one entry per dream→theme link. */
export async function themeLabelsForDreams(dreamIds: string[]): Promise<string[]> {
  if (dreamIds.length === 0) return [];
  const rows = await db
    .select({ label: tags.label })
    .from(dreamTags)
    .innerJoin(tags, eq(dreamTags.tagId, tags.id))
    .where(and(inArray(dreamTags.dreamId, dreamIds), eq(tags.category, 'theme')));
  return rows.map((r) => r.label);
}

/** The most recent insight of a kind, or null. */
export async function latestInsight(kind: string): Promise<Insight | null> {
  return (
    (
      await db
        .select()
        .from(insights)
        .where(eq(insights.kind, kind))
        .orderBy(desc(insights.generatedAt))
        .limit(1)
    )[0] ?? null
  );
}

/** Keep a single insight per kind: drop any prior rows, then insert the fresh one. */
export async function replaceInsight(kind: string, row: NewInsight) {
  await db.delete(insights).where(eq(insights.kind, kind));
  await db.insert(insights).values(row);
}

/** Edit a dream's text (title/transcript/summary). The container re-embeds after. */
export async function updateDream(
  id: string,
  patch: { title?: string; transcript?: string; summary?: string },
) {
  await db.update(dreams).set(patch).where(eq(dreams.id, id));
}

export async function insertChatSession(s: typeof chatSessions.$inferInsert) {
  await db.insert(chatSessions).values(s);
}

export async function insertChatMessage(m: typeof chatMessages.$inferInsert) {
  await db.insert(chatMessages).values(m);
}

/** Bump a session's last-activity time (and optionally its derived title). */
export async function touchChatSession(id: string, lastMessageAt: number, title?: string) {
  await db
    .update(chatSessions)
    .set(title != null ? { lastMessageAt, title } : { lastMessageAt })
    .where(eq(chatSessions.id, id));
}

/** Delete a dream; its tag links cascade via FK. Vectors cleared separately (RAG). */
export async function deleteDream(id: string) {
  await db.delete(dreams).where(eq(dreams.id, id));
}

/** Snapshot every collection (Settings → Export My Data). */
export async function dumpAll() {
  return {
    dreams: await db.select().from(dreams),
    tags: await db.select().from(tags),
    dreamTags: await db.select().from(dreamTags),
    memories: await db.select().from(memories),
    chatSessions: await db.select().from(chatSessions),
    chatMessages: await db.select().from(chatMessages),
    insights: await db.select().from(insights),
  };
}

/** Wipe every collection (Settings → Delete My Data). Vectors cleared separately. */
export async function wipeAll() {
  await db.delete(dreamTags);
  await db.delete(chatMessages);
  await db.delete(chatSessions);
  await db.delete(memories);
  await db.delete(insights);
  await db.delete(tags);
  await db.delete(dreams);
}
