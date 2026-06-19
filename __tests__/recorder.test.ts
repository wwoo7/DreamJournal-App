import { describe, expect, it } from '@jest/globals';

import { MockRecorder, syntheticAmplitude } from '@/audio/MockRecorder';

describe('MockRecorder', () => {
  it('tracks elapsed time and returns a duration on stop', async () => {
    let clock = 1000;
    const r = new MockRecorder(() => clock);
    r.start();
    clock = 1000 + 3200;
    expect(r.elapsedMs()).toBe(3200);

    const { uri, durationSec } = await r.stop();
    expect(durationSec).toBe(3);
    expect(uri).toMatch(/^mock:/);
    expect(r.elapsedMs()).toBe(0); // reset after stop
  });

  it('keeps amplitude within [0,1] across the recording', () => {
    for (let ms = 0; ms < 8000; ms += 137) {
      const a = syntheticAmplitude(ms);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(1);
    }
  });
});
