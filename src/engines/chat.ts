// Chat opener seeded from the user's strongest memory (BRIEF §6 "Chat greeting").
// On device the LLM authors this line; here it is a deterministic, data-driven
// template so the simulator and demo are reproducible. It reads the persisted
// Memory — the string is never hardcoded in a screen.
export interface GreetingMemory {
  label: string;
  summary: string;
}

export function chatGreeting(opts: { name?: string; memory?: GreetingMemory | null }): string {
  const first = opts.name?.trim().split(/\s+/)[0];
  const hi = first ? `Hi ${first}` : 'Hi there';
  const memory = opts.memory;
  if (!memory) return `${hi}, what did you dream about last night?`;
  // An "anticipating a {thing}" memory becomes a gentle check-in:
  // "…anticipating a promotion…" → "did you get that promotion?" (matches the mockup).
  const m = /anticipat\w*\s+(?:a |an |the )?([a-z]+)/i.exec(memory.summary);
  if (m) return `${hi}, did you get that ${m[1].toLowerCase()}?`;
  return `${hi}, want to talk about ${memory.label.toLowerCase()}?`;
}
