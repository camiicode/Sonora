import { describe, it, expect } from 'vitest';
import { parseLrc, findActiveLine, isSyncedLrc } from '@/renderer/utils/lrcParser';

describe('lrcParser.parseLrc', () => {
  it('parses a timestamped line', () => {
    const lines = parseLrc('[01:15.40] Hello world');
    expect(lines).toHaveLength(1);
    expect(lines[0].time).toBeCloseTo(75.4, 5);
    expect(lines[0].text).toBe('Hello world');
  });

  it('handles millisecond timestamps', () => {
    const lines = parseLrc('[00:01.250] line');
    expect(lines[0].time).toBeCloseTo(1.25, 5);
  });

  it('skips empty lines and keeps text', () => {
    const lines = parseLrc('[00:01.00] first\n\n[00:02.00] second');
    expect(lines).toHaveLength(2);
  });

  it('sorts lines by time', () => {
    const lines = parseLrc('[00:05.00] late\n[00:01.00] early');
    expect(lines[0].text).toBe('early');
    expect(lines[1].text).toBe('late');
  });

  it('keeps lines without timestamps with time 0', () => {
    const lines = parseLrc('plain line');
    expect(lines).toHaveLength(1);
    expect(lines[0].time).toBe(0);
    expect(lines[0].text).toBe('plain line');
  });

  it('handles multiple timestamps on one line', () => {
    const lines = parseLrc('[00:01.00][00:02.00] repeated');
    expect(lines).toHaveLength(2);
  });
});

describe('lrcParser.findActiveLine', () => {
  const lines = parseLrc('[00:01.00] a\n[00:05.00] b\n[00:10.00] c');

  it('returns -1 for empty list', () => {
    expect(findActiveLine([], 3)).toBe(-1);
  });

  it('returns -1 before first line', () => {
    expect(findActiveLine(lines, 0)).toBe(-1);
  });

  it('highlights the correct line', () => {
    expect(findActiveLine(lines, 3)).toBe(0);
    expect(findActiveLine(lines, 7)).toBe(1);
    expect(findActiveLine(lines, 12)).toBe(2);
  });
});

describe('lrcParser.isSyncedLrc', () => {
  it('detects synced content', () => {
    expect(isSyncedLrc('[00:01.00] hi')).toBe(true);
  });
  it('returns false for plain text', () => {
    expect(isSyncedLrc('just words')).toBe(false);
  });
});
