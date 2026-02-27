import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { resolve } from 'node:path';
import { runDoctorChecks } from '../src/commands/doctor.js';
import { generateScaffold, mergeHooksIntoSettings } from '../src/scaffold/generator.js';
import type { ProjectInfo } from '../src/util/detect.js';

const TMP = resolve(import.meta.dirname, '__tmp_doctor');

const baseInfo: ProjectInfo = {
  languages: ['TypeScript'],
  frameworks: [],
  tools: ['npm', 'Vitest'],
};

function setupFullInstall(): void {
  generateScaffold(TMP, baseInfo);
  mergeHooksIntoSettings(TMP);
}

beforeEach(() => {
  rmSync(TMP, { recursive: true, force: true });
  mkdirSync(TMP, { recursive: true });
});

afterEach(() => {
  rmSync(TMP, { recursive: true, force: true });
});

describe('runDoctorChecks — all pass', () => {
  it('returns 8 checks', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks).toHaveLength(8);
  });

  it('all checks pass on a clean install', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    const failures = checks.filter((c) => !c.pass);
    expect(failures).toHaveLength(0);
  });
});

describe('check 1 — .clore/ directory exists', () => {
  it('fails when .clore/ is missing', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[0];
    expect(check.pass).toBe(false);
    expect(check.fix).toBeTruthy();
  });

  it('passes when .clore/ exists', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    const checks = runDoctorChecks(TMP);
    expect(checks[0].pass).toBe(true);
  });
});

describe('check 2 — SessionStart hook registered', () => {
  it('fails when settings.json does not exist', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[1];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init/);
  });

  it('fails when settings.json has no clore hook', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(
      resolve(TMP, '.claude/settings.json'),
      JSON.stringify({ hooks: { SessionStart: [] } }),
    );
    const checks = runDoctorChecks(TMP);
    expect(checks[1].pass).toBe(false);
  });

  it('fails when settings.json is invalid JSON', () => {
    mkdirSync(resolve(TMP, '.claude'), { recursive: true });
    writeFileSync(resolve(TMP, '.claude/settings.json'), 'not json {{{');
    const checks = runDoctorChecks(TMP);
    const check = checks[1];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/parsed/);
  });

  it('passes when clore-session-start hook is registered', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[1].pass).toBe(true);
  });
});

describe('check 3 — all 6 skill SKILL.md files exist', () => {
  it('fails when skill files are missing', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[2];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init --force/);
  });

  it('fails when only some skills are missing, listing them in fix', () => {
    generateScaffold(TMP, baseInfo);
    rmSync(resolve(TMP, '.claude/skills/clore-recall/SKILL.md'));
    rmSync(resolve(TMP, '.claude/skills/clore-extract/SKILL.md'));

    const checks = runDoctorChecks(TMP);
    const check = checks[2];
    expect(check.pass).toBe(false);
    expect(check.fix).toContain('/clore-recall');
    expect(check.fix).toContain('/clore-extract');
  });

  it('passes when all 6 skill files exist', () => {
    generateScaffold(TMP, baseInfo);
    mergeHooksIntoSettings(TMP);
    const checks = runDoctorChecks(TMP);
    expect(checks[2].pass).toBe(true);
  });
});

describe('check 4 — clore.md is under line budget', () => {
  it('fails when clore.md does not exist', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[3];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init/);
  });

  it('fails when clore.md exceeds budget', () => {
    mkdirSync(resolve(TMP, '.clore'), { recursive: true });
    // Create a file with 201 lines (default budget is 200)
    writeFileSync(resolve(TMP, '.clore/clore.md'), 'line\n'.repeat(201));
    const checks = runDoctorChecks(TMP);
    const check = checks[3];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/Trim/);
  });

  it('passes when clore.md is within budget', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[3].pass).toBe(true);
  });

  it('includes line count in check name', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[3].name).toMatch(/\d+ lines/);
  });
});

describe('check 5 — memory/index.md is under line budget', () => {
  it('fails when index.md does not exist', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[4];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init/);
  });

  it('fails when index.md exceeds budget', () => {
    mkdirSync(resolve(TMP, '.clore/memory'), { recursive: true });
    // Create a file with 101 lines (default budget is 100)
    writeFileSync(resolve(TMP, '.clore/memory/index.md'), 'line\n'.repeat(101));
    const checks = runDoctorChecks(TMP);
    const check = checks[4];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore-consolidate/);
  });

  it('passes when index.md is within budget', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[4].pass).toBe(true);
  });
});

describe('check 6 — no memory files exceed line budget', () => {
  it('passes when there are no memory files', () => {
    const checks = runDoctorChecks(TMP);
    expect(checks[5].pass).toBe(true);
  });

  it('passes when all memory files are within budget', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[5].pass).toBe(true);
  });

  it('fails when a memory file exceeds the budget', () => {
    generateScaffold(TMP, baseInfo);
    mergeHooksIntoSettings(TMP);
    // Write a file with 201 lines to a memory subdirectory
    const oversizeFile = resolve(TMP, '.clore/memory/project/oversized.md');
    writeFileSync(oversizeFile, 'line\n'.repeat(201));
    const checks = runDoctorChecks(TMP);
    const check = checks[5];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore-consolidate/);
    expect(check.fix).toMatch(/oversized\.md/);
  });

  it('does not flag index.md in check 6', () => {
    mkdirSync(resolve(TMP, '.clore/memory'), { recursive: true });
    // index.md over budget — but check 6 should not count it
    writeFileSync(resolve(TMP, '.clore/memory/index.md'), 'line\n'.repeat(201));
    const checks = runDoctorChecks(TMP);
    expect(checks[5].pass).toBe(true);
  });
});

describe('check 7 — session-start hook is executable', () => {
  it('fails when hook script does not exist', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[6];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init --force/);
  });

  it('fails when hook script exists but is not executable', () => {
    mkdirSync(resolve(TMP, '.claude/hooks'), { recursive: true });
    const hookPath = resolve(TMP, '.claude/hooks/clore-session-start.sh');
    writeFileSync(hookPath, '#!/usr/bin/env bash\necho hi\n');
    chmodSync(hookPath, 0o644); // not executable
    const checks = runDoctorChecks(TMP);
    const check = checks[6];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/chmod/);
  });

  it('passes when hook script exists and is executable', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[6].pass).toBe(true);
  });
});

describe('check 8 — config version', () => {
  it('fails when config.yaml does not exist', () => {
    const checks = runDoctorChecks(TMP);
    const check = checks[7];
    expect(check.pass).toBe(false);
    expect(check.fix).toMatch(/clore init/);
  });

  it('fails when config version is wrong', () => {
    setupFullInstall();
    // Overwrite config.yaml with a wrong version
    writeFileSync(
      resolve(TMP, '.clore/config.yaml'),
      'version: "1.0.0"\n',
    );
    const checks = runDoctorChecks(TMP);
    const check = checks[7];
    expect(check.pass).toBe(false);
    expect(check.fix).toContain('1.0.0');
    expect(check.fix).toContain('2.0.0');
  });

  it('passes when config version matches expected', () => {
    setupFullInstall();
    const checks = runDoctorChecks(TMP);
    expect(checks[7].pass).toBe(true);
  });
});
