export function formatApiError(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!err) return fallback;
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : fallback;

  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as {
        error?: { code?: number; message?: string; status?: string } | string;
        message?: string;
      };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
      if (typeof parsed.error === 'object' && parsed.error !== null) {
        const msg = parsed.error.message || '';
        const lower = msg.toLowerCase();
        if (
          parsed.error.code === 503 ||
          parsed.error.status === 'UNAVAILABLE' ||
          lower.includes('high demand')
        ) {
          return 'The AI service is temporarily busy due to high demand. Please retry in a moment or load a ready-made blueprint.';
        }
        if (
          parsed.error.code === 429 ||
          lower.includes('resource_exhausted') ||
          lower.includes('quota')
        ) {
          return 'Too many AI requests right now. Please wait a few seconds and try again.';
        }
        if (msg.trim()) return msg.trim();
      }
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        return parsed.message.trim();
      }
    } catch {
      // fall through to raw message cleanup
    }
  }

  return trimmed;
}
