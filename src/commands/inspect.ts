import chalk from 'chalk';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findProjectRoot } from '../util/git.js';
import { readConfig } from '../util/config.js';

export function inspectCommand(): void {
  const projectRoot = findProjectRoot();
  const cloreDir = resolve(projectRoot, '.clore');

  if (!existsSync(cloreDir)) {
    console.log(chalk.red('Clore is not initialized in this project.'));
    console.log(`Run ${chalk.cyan('clore init')} to get started.`);
    return;
  }

  const config = readConfig(projectRoot);

  console.log(chalk.bold('Clore Context Preview'));
  console.log(chalk.dim('This is exactly what would be injected at session start:'));
  console.log(chalk.dim('═'.repeat(60)));
  console.log();

  // clore.md
  const cloreMdPath = resolve(cloreDir, 'clore.md');
  if (existsSync(cloreMdPath)) {
    const content = readFileSync(cloreMdPath, 'utf-8');
    const lines = content.trimEnd().split('\n');
    const truncated = lines.slice(0, config.budgets.clore_md_max_lines);

    const cloreMdRatio = lines.length / config.budgets.clore_md_max_lines;
    const cloreMdWarning = cloreMdRatio > 0.8
      ? chalk.yellow(` ⚠ ${lines.length}/${config.budgets.clore_md_max_lines} lines (approaching budget)`)
      : '';

    console.log(chalk.bold.cyan('## Project Context (clore.md)') + cloreMdWarning);
    console.log(truncated.join('\n'));

    if (lines.length > config.budgets.clore_md_max_lines) {
      console.log(chalk.yellow(`\n... truncated at ${config.budgets.clore_md_max_lines} lines (${lines.length} total)`));
    }
    console.log();
  } else {
    console.log(chalk.yellow('clore.md not found'));
    console.log();
  }

  // memory/index.md
  const indexMdPath = resolve(cloreDir, 'memory/index.md');
  if (existsSync(indexMdPath)) {
    const content = readFileSync(indexMdPath, 'utf-8');
    const lines = content.trimEnd().split('\n');
    const truncated = lines.slice(0, config.budgets.index_md_max_lines);

    const indexRatio = lines.length / config.budgets.index_md_max_lines;
    const indexWarning = indexRatio > 0.8
      ? chalk.yellow(` ⚠ ${lines.length}/${config.budgets.index_md_max_lines} lines (approaching budget)`)
      : '';

    console.log(chalk.bold.cyan('## Memory Index') + indexWarning);
    console.log(truncated.join('\n'));

    if (lines.length > config.budgets.index_md_max_lines) {
      console.log(chalk.yellow(`\n... truncated at ${config.budgets.index_md_max_lines} lines (${lines.length} total)`));
    }
    console.log();
  } else {
    console.log(chalk.dim('No memory index yet'));
    console.log();
  }

  console.log(chalk.dim('═'.repeat(60)));
  console.log(chalk.dim('Skills available: /clore-recall, /clore-remember, /clore-consolidate, /clore-extract, /clore-snapshot, /clore-status'));
}
