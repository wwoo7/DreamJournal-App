import { describe, expect, it } from '@jest/globals';

import { createMockAI } from '@/ai/mock/MockManager';

async function collect(stream: AsyncIterable<string>): Promise<string> {
  let out = '';
  for await (const chunk of stream) out += chunk;
  return out;
}

describe('MockManager', () => {
  const ai = createMockAI();

  it('embeds deterministically to a unit vector', async () => {
    const a = await ai.embedder.embed('missing my flight');
    const b = await ai.embedder.embed('missing my flight');
    expect(a).toEqual(b);
    const norm = Math.sqrt(a.reduce((s, x) => s + x * x, 0));
    expect(norm).toBeCloseTo(1, 5);
  });

  it('summarizes a known transcript to its demo title', async () => {
    const { title, summary } = await ai.llm.summarize(
      "Okay so I'm at the airport and I already know I'm late, like I can feel it before anything " +
        "even happens. I'm looking for my gate but the numbers keep climbing. 40, 50, 60, and mine's " +
        'always further down, and the hallway just keeps getting longer. I’m trying to run but my ' +
        'legs feel frozen, and when I try to shout for them to hold the plane nothing comes out.',
    );
    expect(title).toBe('Missing my flight');
    expect(summary.length).toBeGreaterThan(0);
  });

  it('retrieves the most relevant dream for a query', async () => {
    const hits = await ai.rag.retrieve('promotion at work', 2);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].dreamId).toBe('d-promo');
  });

  it('streams the greeting when there is no user turn', async () => {
    const text = await collect(ai.llm.chat([], []));
    expect(text.trim()).toBe('Hi Jessica, did you get that promotion?');
  });

  it('lists models and reports readiness', () => {
    expect(ai.models.list().length).toBeGreaterThan(0);
    expect(ai.models.isReady('LFM2_5_1_2B_INSTRUCT')).toBe(true);
  });
});
