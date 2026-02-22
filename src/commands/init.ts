import chalk from 'chalk';
import { findProjectRoot } from '../util/git.js';
import { detectProject } from '../util/detect.js';
import { generateScaffold, mergeHooksIntoSettings } from '../scaffold/generator.js';

interface InitOptions {
  force?: boolean;
}

export function initCommand(options: InitOptions): void {
  const projectRoot = findProjectRoot();

  console.log(chalk.bold('Clore') + ' — initializing memory system');
  console.log(`Project root: ${chalk.dim(projectRoot)}`);
  console.log();

  // Auto-detect project info
  const projectInfo = detectProject(projectRoot);
  if (projectInfo.languages.length > 0) {
    const parts = [projectInfo.languages.join(', ')];
    if (projectInfo.frameworks.length > 0) parts.push(projectInfo.frameworks.join(', '));
    if (projectInfo.tools.length > 0) parts.push(projectInfo.tools.join(', '));
    console.log(`Detected: ${chalk.cyan(parts.join(' + '))}`);
  }

  // Generate scaffold
  const { created, skipped } = generateScaffold(projectRoot, projectInfo, { force: options.force });

  // Merge hooks into settings.json
  mergeHooksIntoSettings(projectRoot);
  console.log(chalk.green('  ✓') + ' Merged hooks into .claude/settings.json');

  console.log();

  if (created.length > 0) {
    console.log(chalk.green(`Created ${created.length} files:`));
    for (const file of created) {
      console.log(chalk.dim(`  + ${file}`));
    }
  }

  if (skipped.length > 0) {
    console.log(chalk.yellow(`\nSkipped ${skipped.length} existing files (use --force to overwrite):`));
    for (const file of skipped) {
      console.log(chalk.dim(`  ~ ${file}`));
    }
  }

  console.log();
  console.log(chalk.bold.green('✓ Clore initialized!'));
  console.log();
  console.log('Next steps:');
  console.log(`  1. Edit ${chalk.cyan('.clore/clore.md')} to describe your project`);
  console.log(`  2. Start a Claude Code session — context will be injected automatically`);
  console.log(`  3. Use ${chalk.cyan('/clore-remember')} to save discoveries`);
  console.log(`  4. Use ${chalk.cyan('/clore-recall')} to search memory`);
  console.log(`  5. Use ${chalk.cyan('/clore-extract')} to capture session learnings`);
  console.log(`  6. Use ${chalk.cyan('/clore-snapshot')} to save task state for handoff`);
  console.log(`  7. Run ${chalk.cyan('/clore-consolidate')} periodically to organize memories`);
  console.log(`  8. Use ${chalk.cyan('/clore-status')} to check memory health`);
}
