// Model catalog with per-million-token pricing (USD) and metadata.
// Prices are illustrative and used to derive cost from token counts.
// tier: open | closed | fine-tuned | local  (mirrors the "model portfolio" pillar)
export const MODELS = {
  'claude-opus-5': {
    provider: 'Anthropic', tier: 'closed', class: 'frontier',
    inputPerM: 15.0, outputPerM: 75.0, quality: 0.98, avgLatencyMs: 1900,
  },
  'claude-sonnet-5': {
    provider: 'Anthropic', tier: 'closed', class: 'balanced',
    inputPerM: 3.0, outputPerM: 15.0, quality: 0.93, avgLatencyMs: 900,
  },
  'claude-haiku-4-5': {
    provider: 'Anthropic', tier: 'closed', class: 'fast',
    inputPerM: 0.8, outputPerM: 4.0, quality: 0.85, avgLatencyMs: 420,
  },
  'gpt-4o': {
    provider: 'OpenAI', tier: 'closed', class: 'balanced',
    inputPerM: 2.5, outputPerM: 10.0, quality: 0.92, avgLatencyMs: 850,
  },
  'gpt-4o-mini': {
    provider: 'OpenAI', tier: 'closed', class: 'fast',
    inputPerM: 0.15, outputPerM: 0.6, quality: 0.82, avgLatencyMs: 500,
  },
  'llama-3.1-70b': {
    provider: 'Meta', tier: 'open', class: 'balanced',
    inputPerM: 0.6, outputPerM: 0.8, quality: 0.86, avgLatencyMs: 700,
  },
  'llama-3.1-8b-local': {
    provider: 'Self-hosted', tier: 'local', class: 'fast',
    inputPerM: 0.05, outputPerM: 0.08, quality: 0.72, avgLatencyMs: 300,
  },
  'support-ft-mini': {
    provider: 'Self-hosted', tier: 'fine-tuned', class: 'fast',
    inputPerM: 0.4, outputPerM: 1.2, quality: 0.88, avgLatencyMs: 480,
  },
};

export const DEFAULT_MODEL = 'claude-sonnet-5';

// Cost in USD for a single call given token counts.
export function costFor(model, promptTokens, completionTokens) {
  const m = MODELS[model] || MODELS[DEFAULT_MODEL];
  const input = (promptTokens / 1_000_000) * m.inputPerM;
  const output = (completionTokens / 1_000_000) * m.outputPerM;
  return input + output;
}

export function modelMeta(model) {
  return MODELS[model] || null;
}
