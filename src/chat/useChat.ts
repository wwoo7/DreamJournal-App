// Shared chat engine for the Analysis tab (live, lazy session) and the chat/[id] route
// (a saved session from history). Streams the assistant reply from the (mock on the
// simulator) LLM with RAG retrieval + memory injection (the greeting carries the memory
// through history) + cited-dream chips. Messages persist to chat_messages.
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { getAI } from '@/ai';
import type { ChatTurn } from '@/ai/types';
import { deleteRecording, ensureMicPermission, getRecorder, type Recorder } from '@/audio';
import { db } from '@/db/client';
import { insertChatMessage, messagesForSessionQuery, touchChatSession } from '@/db/repo';
import { dreams as dreamsTable } from '@/db/schema';
import { newId } from '@/lib/id';
import type { ChatMessageVM } from '@/screens/ChatView';
import { useProfileStore } from '@/store/useProfileStore';

export function useChat(
  sessionId: string | null,
  ensureSession: () => Promise<string>,
  seedTurns: ChatTurn[] = [],
) {
  const { data: msgRows } = useLiveQuery(messagesForSessionQuery(sessionId ?? '__none__'), [sessionId]);
  const { data: dreamRows } = useLiveQuery(
    db.select({ id: dreamsTable.id, title: dreamsTable.title }).from(dreamsTable),
  );

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [amplitudes, setAmplitudes] = useState<number[]>([]);
  const recorderRef = useRef<Recorder | null>(null);

  // Drive the inline recording waveform from the mic's live amplitude.
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      const r = recorderRef.current;
      if (r) setAmplitudes((prev) => [...prev, r.amplitude()].slice(-28));
    }, 90);
    return () => clearInterval(id);
  }, [recording]);

  const titleById = new Map(dreamRows.map((d) => [d.id, d.title]));
  const messages: ChatMessageVM[] = msgRows.map((m) => ({
    id: m.id,
    role: m.role,
    text: m.content,
    cited: (m.citedDreamIds ?? [])
      .filter((did) => titleById.has(did))
      .map((did) => ({ id: did, title: titleById.get(did) ?? '' })),
  }));

  const runChat = async (text: string) => {
    const t = text.trim();
    if (!t || streaming != null) return;
    const id = await ensureSession();
    const ai = getAI();
    const now = Date.now();
    await insertChatMessage({
      id: newId('cm'),
      sessionId: id,
      role: 'user',
      content: t,
      createdAt: now,
      citedDreamIds: [],
    });
    await touchChatSession(id, now);

    // RAG: only real matches. Memory injection rides in the history — on the very first
    // turn msgRows is still empty, so fall back to the seed (the memory-seeded greeting).
    const hits = (await ai.rag.retrieve(t, 3)).filter((h) => h.score > 0);
    const prior: ChatTurn[] = msgRows.length
      ? msgRows.map((m) => ({ role: m.role, content: m.content }))
      : seedTurns;
    const history: ChatTurn[] = [...prior, { role: 'user', content: t }];

    await activateKeepAwakeAsync('dream-chat'); // on-device reply generation can run many seconds
    try {
      setStreaming('');
      let acc = '';
      for await (const chunk of ai.llm.chat(history, hits)) {
        acc += chunk;
        setStreaming(acc);
      }
      await insertChatMessage({
        id: newId('cm'),
        sessionId: id,
        role: 'assistant',
        content: acc.trim(),
        createdAt: Date.now(),
        citedDreamIds: Array.from(new Set(hits.map((h) => h.dreamId))),
      });
      await touchChatSession(id, Date.now());
    } finally {
      setStreaming(null);
      deactivateKeepAwake('dream-chat');
    }
  };

  const send = () => {
    const t = input;
    setInput('');
    void runChat(t);
  };

  // Voice input: tap to start recording (drives the inline waveform), tap again to stop →
  // transcribe on-device (getRecorder()/STT — the mock on the simulator) → fill the
  // message field. Errors are swallowed so a failed transcription just leaves the field.
  const mic = async () => {
    if (streaming != null || transcribing) return;
    if (recording) {
      setRecording(false);
      const r = recorderRef.current;
      recorderRef.current = null;
      if (!r) return;
      setTranscribing(true);
      try {
        const { uri } = await r.stop();
        const { text } = await getAI().stt.transcribe(uri, {
          language: useProfileStore.getState().spokenLanguage,
        });
        deleteRecording(uri);
        const t = text.trim();
        if (t) setInput((prev) => (prev ? `${prev} ${t}` : t));
      } catch {
        // leave the field as-is on a transcription failure
      } finally {
        setTranscribing(false);
      }
    } else {
      if (!(await ensureMicPermission())) return;
      setAmplitudes([]);
      const r = getRecorder();
      recorderRef.current = r;
      r.start();
      setRecording(true);
    }
  };

  return {
    messages,
    streaming,
    input,
    setInput,
    recording,
    transcribing,
    amplitudes,
    send,
    mic,
    openDream: (did: string) => router.push(`/dream/${did}`),
  };
}
