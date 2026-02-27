import chalk from 'chalk';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { findProjectRoot } from '../util/git.js';
import { readConfig } from '../util/config.js';
import { countLines } from '../util/fs.js';
import { CORE_SKILLS, EXPECTED_CONFIG_VERSION } from '../util/constants.js';

export interface CheckResult {
  name: string;
  pass: boolean;
  fix?: string;
}

function isExecutable(filePath: string): boolean {
  if (!existsSync(filePath)) return false;
  return Boolean(statSync(filePath).mode & 0o100);
}

function collectMemoryFiles(dir: string): string[] {
  const files: string[] = [];
  if (!existsSync(dir)) return files;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMemoryFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.md') && !entry.name.startsWith('.')) {
      files.push(fullPath);
    }
  }
  return files;
}

export function runDoctorChecks(projectRoot: string): CheckResult[] {
  const cloreDir = resolve(projectRoot, '.clore');
  const config = readConfig(projectRoot);
  const checks: CheckResult[] = [];

  // 1. .clore/ directory exists
  checks.push({
    name: '.clore/ directory exists',
    pass: existsSync(cloreDir),
    fix: 'Run `clore init` to initialize Clore in this project',
  });

  // 2. SessionStart hook registered in .claude/settings.json
  const settingsPath = resolve(projectRoot, '.claude', 'settings.json');
  let sessionStartPass = false;
  let sessionStartFix: string | undefined;

  if (!existsSync(settingsPath)) {
    sessionStartFix = 'Run `clore init` to create .claude/settings.json with the SessionStart hook';
  } else {
    try {
      const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
      const hooks = settings.hooks || {};
      sessionStartPass = (hooks.SessionStart || []).some(
        (group: { hooks?: Record<string, string>[] }) =>
          group.hooks?.some((h) => h.command?.includes('clore-session-start')),
      );
      if (!sessionStartPass) {
        sessionStartFix = 'Run `clore init` to register the SessionStart hook in .claude/settings.json';
      }
    } catch {
      sessionStartFix = '.claude/settings.json could not be parsed — fix the JSON then run `clore init`';
    }
  }
  checks.push({
    name: 'SessionStart hook registered in .claude/settings.json',
    pass: sessionStartPass,
    fix: sessionStartFix,
  });

  // 3. All skill SKILL.md files exist
  const missingSkills = CORE_SKILLS.filter(
    (skill) => !existsSync(resolve(projectRoot, '.claude', 'skills', skill, 'SKILL.md')),
  );
  checks.push({
    name: `All ${CORE_SKILLS.length} skill SKILL.md files exist`,
    pass: missingSkills.length === 0,
    fix:
      missingSkills.length > 0
        ? `Run \`clore init --force\` to regenerate missing skills: ${missingSkills.map((s) => `/${s}`).join(', ')}`
        : undefined,
  });

  // 4. clore.md is under the configured line budget
  const cloreMdPath = resolve(cloreDir, 'clore.md');
  const cloreMdExists = existsSync(cloreMdPath);
  const cloreMdLines = countLines(cloreMdPath);
  const cloreMdBudget = config.budgets.clore_md_max_lines;
  checks.push({
    name: `clore.md is under the ${cloreMdBudget}-line budget (${cloreMdExists ? `${cloreMdLines} lines` : 'file not found'})`,
    pass: cloreMdExists && cloreMdLines <= cloreMdBudget,
    fix: !cloreMdExists
      ? 'Run `clore init` to create clore.md'
      : `Trim clore.md to under ${cloreMdBudget} lines — archive older context to memory files`,
  });

  // 5. index.md is under the configured line budget
  const indexMdPath = resolve(cloreDir, 'memory', 'index.md');
  const indexMdExists = existsSync(indexMdPath);
  const indexMdLines = countLines(indexMdPath);
  const indexMdBudget = config.budgets.index_md_max_lines;
  checks.push({
    name: `memory/index.md is under the ${indexMdBudget}-line budget (${indexMdExists ? `${indexMdLines} lines` : 'file not found'})`,
    pass: indexMdExists && indexMdLines <= indexMdBudget,
    fix: !indexMdExists
      ? 'Run `clore init` to create memory/index.md'
      : `Run \`/clore-consolidate\` to compact the memory index`,
  });

  // 6. No memory subdirectory files exceed their line budget
  const memorySubdirs = ['memory/project', 'memory/domains', 'memory/tasks', 'memory/archive'];
  const fileBudget = config.budgets.memory_file_max_lines;
  const overBudgetFiles: string[] = [];
  for (const subdir of memorySubdirs) {
    const subdirPath = resolve(cloreDir, subdir);
    for (const filePath of collectMemoryFiles(subdirPath)) {
      if (countLines(filePath) > fileBudget) {
        overBudgetFiles.push(filePath.replace(cloreDir + '/', ''));
      }
    }
  }
  checks.push({
    name: `No memory files exceed the ${fileBudget}-line budget`,
    pass: overBudgetFiles.length === 0,
    fix:
      overBudgetFiles.length > 0
        ? `Run \`/clore-consolidate\` to compact oversize files: ${overBudgetFiles.join(', ')}`
        : undefined,
  });

  // 7. Session-start hook script is executable
  const hookPath = resolve(projectRoot, '.claude', 'hooks', 'clore-session-start.sh');
  const hookExists = existsSync(hookPath);
  checks.push({
    name: 'Session-start hook script is executable',
    pass: hookExists && isExecutable(hookPath),
    fix: !hookExists
      ? 'Run `clore init --force` to recreate the hook script'
      : `Run \`chmod +x .claude/hooks/clore-session-start.sh\` to make it executable`,
  });

  // 8. Config version matches expected version
  const configPath = resolve(projectRoot, '.clore', 'config.yaml');
  const configExists = existsSync(configPath);
  checks.push({
    name: `config.yaml version is ${EXPECTED_CONFIG_VERSION}`,
    pass: configExists && config.version === EXPECTED_CONFIG_VERSION,
    fix: !configExists
      ? 'Run `clore init` to create config.yaml'
      : `Update config.yaml version from "${config.version}" to "${EXPECTED_CONFIG_VERSION}" or run \`clore init --force\``,
  });

  return checks;
}

export function doctorCommand(): void {
  const projectRoot = findProjectRoot();
  const checks = runDoctorChecks(projectRoot);

  const passCount = checks.filter((c) => c.pass).length;
  const failCount = checks.length - passCount;

  console.log(chalk.bold('Clore Doctor'));
  console.log(chalk.dim('─'.repeat(50)));
  console.log();

  for (const check of checks) {
    const icon = check.pass ? chalk.green('✓') : chalk.red('✗');
    console.log(`  ${icon} ${check.name}`);
    if (!check.pass && check.fix) {
      console.log(`    ${chalk.dim('→')} ${chalk.yellow(check.fix)}`);
    }
  }

  console.log();
  console.log(chalk.dim('─'.repeat(50)));

  if (failCount === 0) {
    console.log(chalk.bold.green(`✓ All ${passCount} checks passed`));
  } else {
    console.log(
      chalk.bold.red(`✗ ${failCount} check${failCount > 1 ? 's' : ''} failed`) +
        chalk.dim(`, ${passCount} passed`),
    );
  }
}
