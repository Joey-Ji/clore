import chalk from 'chalk';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { findProjectRoot } from '../util/git.js';
import { readConfig } from '../util/config.js';

function countLines(filePath: string): number {
  if (!existsSync(filePath)) return 0;
  return readFileSync(filePath, 'utf-8').split('\n').length;
}

function countFilesInDir(dirPath: string): number {
  if (!existsSync(dirPath)) return 0;
  return readdirSync(dirPath).filter(f => !f.startsWith('.')).length;
}

function formatBudget(current: number, max: number): string {
  const ratio = current / max;
  const bar = '█'.repeat(Math.round(ratio * 20)).padEnd(20, '░');
  const color = ratio > 0.9 ? chalk.red : ratio > 0.7 ? chalk.yellow : chalk.green;
  return `${color(bar)} ${current}/${max} lines`;
}

export function statusCommand(): void {
  const projectRoot = findProjectRoot();
  const cloreDir = resolve(projectRoot, '.clore');

  if (!existsSync(cloreDir)) {
    console.log(chalk.red('Clore is not initialized in this project.'));
    console.log(`Run ${chalk.cyan('clore init')} to get started.`);
    return;
  }

  const config = readConfig(projectRoot);

  console.log(chalk.bold('Clore Status'));
  console.log(chalk.dim('─'.repeat(50)));

  // Budget usage
  const cloreMdLines = countLines(resolve(cloreDir, 'clore.md'));
  const indexMdLines = countLines(resolve(cloreDir, 'memory/index.md'));

  console.log();
  console.log(chalk.bold('Context Budgets'));
  console.log(`  clore.md:   ${formatBudget(cloreMdLines, config.budgets.clore_md_max_lines)}`);
  console.log(`  index.md:   ${formatBudget(indexMdLines, config.budgets.index_md_max_lines)}`);

  // Memory layers
  console.log();
  console.log(chalk.bold('Memory Layers'));

  const layers = [
    { name: 'project', dir: 'memory/project' },
    { name: 'domains', dir: 'memory/domains' },
    { name: 'tasks', dir: 'memory/tasks' },
    { name: 'archive', dir: 'memory/archive' },
  ];

  for (const layer of layers) {
    const dirPath = resolve(cloreDir, layer.dir);
    const fileCount = countFilesInDir(dirPath);
    const status = fileCount === 0 ? chalk.dim('empty') : chalk.cyan(`${fileCount} files`);
    console.log(`  ${layer.name.padEnd(10)} ${status}`);
  }

  // Guidelines
  console.log();
  console.log(chalk.bold('Guidelines'));
  const guidelinesDir = resolve(cloreDir, 'guidelines');
  const guidelineFiles = ['extraction.md', 'consolidation.md', 'memory-management.md'];
  for (const file of guidelineFiles) {
    const exists = existsSync(resolve(guidelinesDir, file));
    const icon = exists ? chalk.green('✓') : chalk.red('✗');
    console.log(`  ${icon} ${file}`);
  }

  // Hooks & Skills
  console.log();
  console.log(chalk.bold('Integration'));
  const settingsPath = resolve(projectRoot, '.claude', 'settings.json');
  if (existsSync(settingsPath)) {
    try {
      const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
      const hooks = settings.hooks || {};
      const hasSessionStart = (hooks.SessionStart || []).some(
        (group: { hooks?: Record<string, string>[] }) =>
          group.hooks?.some((h) => h.command?.includes('clore-session-start')),
      );
      console.log(`  SessionStart hook: ${hasSessionStart ? chalk.green('✓') : chalk.red('✗')}`);
    } catch {
      console.log(chalk.yellow('  Could not parse .claude/settings.json'));
    }
  } else {
    console.log(chalk.yellow('  .claude/settings.json not found'));
  }

  const skills = [
    'clore-recall',
    'clore-remember',
    'clore-consolidate',
    'clore-extract',
    'clore-snapshot',
    'clore-status',
  ];
  for (const skill of skills) {
    const skillPath = resolve(projectRoot, '.claude', 'skills', skill, 'SKILL.md');
    const exists = existsSync(skillPath);
    console.log(`  /${skill}: ${exists ? chalk.green('✓') : chalk.red('✗')}`);
  }
}
