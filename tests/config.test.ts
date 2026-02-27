import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readConfig } from '../src/util/config.js';

const TMP = resolve(import.meta.dirname, '__tmp_config');

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('readConfig', () => {
  it('returns defaults when config.yaml does not exist', () => {
    const config = readConfig(TMP);

    expect(config.version).toBe('2.0.0');
    expect(config.budgets.clore_md_max_lines).toBe(200);
    expect(config.budgets.index_md_max_lines).toBe(100);
    expect(config.budgets.memory_file_max_lines).toBe(200);
    expect(config.budgets.max_learnings_per_session).toBe(15);
    expect(config.layers.project).toBe(true);
    expect(config.layers.domains).toBe(true);
    expect(config.layers.tasks).toBe(true);
    expect(config.skills.core).toHaveLength(6);
    expect(config.skills.core).toContain('clore-recall');
    expect(config.skills.core).toContain('clore-extract');
    expect(config.skills.core).toContain('clore-snapshot');
    expect(config.skills.core).toContain('clore-status');
  });

  it('reads custom values from config.yaml', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.clore/config.yaml'),
      `version: "2.1.0"
budgets:
  clore_md_max_lines: 250
  index_md_max_lines: 120
  memory_file_max_lines: 250
  max_learnings_per_session: 20
layers:
  project: true
  domains: false
  tasks: true
`,
    );

    const config = readConfig(TMP);
    expect(config.version).toBe('2.1.0');
    expect(config.budgets.clore_md_max_lines).toBe(250);
    expect(config.budgets.index_md_max_lines).toBe(120);
    expect(config.budgets.max_learnings_per_session).toBe(20);
    expect(config.layers.domains).toBe(false);
  });

  it('deep-merges partial budgets with defaults', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.clore/config.yaml'),
      `budgets:
  clore_md_max_lines: 300
`,
    );

    const config = readConfig(TMP);
    expect(config.budgets.clore_md_max_lines).toBe(300);
    // Other budget keys should retain defaults
    expect(config.budgets.index_md_max_lines).toBe(100);
    expect(config.budgets.memory_file_max_lines).toBe(200);
    expect(config.budgets.max_learnings_per_session).toBe(15);
  });

  it('deep-merges partial layers with defaults', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.clore/config.yaml'),
      `layers:
  domains: false
`,
    );

    const config = readConfig(TMP);
    expect(config.layers.domains).toBe(false);
    // Other layer keys should retain defaults
    expect(config.layers.project).toBe(true);
    expect(config.layers.tasks).toBe(true);
  });

  it('returns defaults for corrupt config.yaml', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    writeFileSync(resolve(TMP, '.clore/config.yaml'), '{{{{not yaml}}}}');

    const config = readConfig(TMP);
    expect(config.version).toBe('2.0.0');
    expect(config.budgets.clore_md_max_lines).toBe(200);
  });
});
