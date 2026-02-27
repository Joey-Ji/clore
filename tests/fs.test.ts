import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { countLines } from '../src/util/fs.js';

const TMP = resolve(import.meta.dirname, '__tmp_fs');

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('countLines', () => {
  it('returns 0 for a non-existent file', () => {
    expect(countLines(resolve(TMP, 'nope.txt'))).toBe(0);
  });

  it('returns 0 for an empty file', () => {
    writeFileSync(resolve(TMP, 'empty.txt'), '');
    expect(countLines(resolve(TMP, 'empty.txt'))).toBe(0);
  });

  it('returns 1 for a single line with trailing newline', () => {
    writeFileSync(resolve(TMP, 'one.txt'), 'hello\n');
    expect(countLines(resolve(TMP, 'one.txt'))).toBe(1);
  });

  it('returns 1 for a single line without trailing newline', () => {
    writeFileSync(resolve(TMP, 'one-no-nl.txt'), 'hello');
    expect(countLines(resolve(TMP, 'one-no-nl.txt'))).toBe(1);
  });

  it('returns correct count for multi-line files', () => {
    writeFileSync(resolve(TMP, 'multi.txt'), 'a\nb\nc\n');
    expect(countLines(resolve(TMP, 'multi.txt'))).toBe(3);
  });

  it('returns correct count for multi-line files without trailing newline', () => {
    writeFileSync(resolve(TMP, 'multi-no-nl.txt'), 'a\nb\nc');
    expect(countLines(resolve(TMP, 'multi-no-nl.txt'))).toBe(3);
  });
});
