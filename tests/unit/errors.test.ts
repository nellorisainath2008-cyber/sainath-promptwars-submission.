import { describe, expect, it } from 'vitest';
import { formatApiError } from '../../src/lib/errors.ts';

describe('formatApiError', () => {
  it('returns fallback for null, undefined, or whitespace input', () => {
    expect(formatApiError(null)).toBe('Something went wrong. Please try again.');
    expect(formatApiError(undefined, 'Custom fallback')).toBe('Custom fallback');
    expect(formatApiError(new Error('   '), 'Empty error')).toBe('Empty error');
    expect(formatApiError({ unknown: true }, 'Fallback obj')).toBe('Fallback obj');
  });

  it('unwraps plain string and Error messages directly', () => {
    expect(formatApiError('Network disconnected')).toBe('Network disconnected');
    expect(formatApiError(new Error('Invalid milestone ID.'))).toBe('Invalid milestone ID.');
  });

  it('parses nested JSON error string fields', () => {
    expect(formatApiError('{"error":"Project title is required."}')).toBe(
      'Project title is required.'
    );
    expect(formatApiError('Prefix: {"message":"Database connection refused"}')).toBe(
      'Database connection refused'
    );
  });

  it('maps Gemini 503 UNAVAILABLE and high-demand errors to friendly copy', () => {
    const err503 = new Error(
      'ApiError: {"error":{"code":503,"message":"Model unavailable","status":"UNAVAILABLE"}}'
    );
    expect(formatApiError(err503)).toContain('temporarily busy due to high demand');

    const errDemand = new Error('{"error":{"code":500,"message":"Engine under HIGH DEMAND"}}');
    expect(formatApiError(errDemand)).toContain('temporarily busy due to high demand');
  });

  it('maps 429 rate-limit and quota errors to friendly copy', () => {
    const err429 = new Error(
      '{"error":{"code":429,"message":"RESOURCE_EXHAUSTED for project"}}'
    );
    expect(formatApiError(err429)).toContain('Too many AI requests right now');

    const errQuota = new Error('{"error":{"code":400,"message":"User quota exceeded"}}');
    expect(formatApiError(errQuota)).toContain('Too many AI requests right now');
  });

  it('falls back cleanly when JSON payload is malformed', () => {
    const malformed = '{error: not valid json}';
    expect(formatApiError(malformed)).toBe(malformed);
  });
});
