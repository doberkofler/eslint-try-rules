#!/usr/bin/env node
import {realpathSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';

import ansis from 'ansis';
import {Command} from 'commander';

import {version} from '../package.json' with {type: 'json'};
import {runLint} from './lint.ts';
import {printConsoleReport} from './report-console.ts';
import {generateHtml} from './report-html.ts';
import {parseRulesFile} from './rules.ts';
import {type OutputOption, type SortOption} from './types.ts';

/** Package version reported by the CLI. */
const VERSION = version;
const OUTPUT_OPTIONS = new Set<string>(['console', 'html', 'both']);

/**
 * Checks whether a requested sort option is supported.
 * @param value - Requested sort option.
 * @returns Whether the value is a supported sort option.
 */
const isSortOption = (value: string): value is SortOption => value === 'rule' || value === 'severity';

/**
 * Checks whether a requested output option is supported.
 * @param value - Requested output option.
 * @returns Whether the value is a supported output option.
 */
const isOutputOption = (value: string): value is OutputOption => OUTPUT_OPTIONS.has(value);

/**
 * Main CLI execution.
 * @returns A promise that resolves after reports are generated.
 */
export const main = async (): Promise<void> => {
	const start = performance.now();
	const program = new Command();
	program
		.name('eslint-try-rules')
		.version(VERSION)
		.description('Try stricter ESLint rules on your codebase.')
		.argument('[patterns...]', 'Files/directories/globs to lint.', ['.'])
		.requiredOption('--rules <path>', 'Path to a JSON/JSONC file containing the ESLint rules to test.')
		.option('--config <path>', "Path to your project's ESLint configuration file.")
		.option('--sort <type>', 'Sort results by "rule" (default) or "severity" (errors + warnings).', 'rule')
		.option('--output <type>', 'Output format: "console", "html", or "both" (default).', 'both')
		.option('--silent', 'Suppress progress messages.');
	program.parse();

	const options = program.opts<{rules: string; config?: string; sort: string; output: string; silent?: boolean}>();
	if (!isSortOption(options.sort)) {
		throw new Error('Invalid sort option. Use "rule" or "severity".');
	}
	if (!isOutputOption(options.output)) {
		throw new Error('Invalid output option. Use "console", "html" or "both".');
	}

	const patterns = program.args;
	const cwd = process.cwd();
	const rules = parseRulesFile(path.resolve(cwd, options.rules));
	if (options.silent !== true) {
		const ruleCount = ansis.bold(String(Object.keys(rules).length));
		console.log(`${ansis.bold.bgBlue.white(' ESLint Try Rules ')} ${ansis.dim(` v${VERSION}`)}`);
		console.log(`${ansis.bold.blue('ℹ')} Starting eslint-try-rules for ${ruleCount} rules...\n`);
	}

	const configPath = options.config ?? '';
	const resolvedConfig = configPath === '' ? undefined : path.resolve(cwd, configPath);
	const finalResults = await runLint(cwd, rules, patterns, resolvedConfig, options.silent);
	if (options.output === 'console' || options.output === 'both') {
		printConsoleReport(finalResults, options.sort);
	}

	let outputPath = '';
	if (options.output === 'html' || options.output === 'both') {
		const html = generateHtml(finalResults);
		outputPath = path.resolve(cwd, 'eslint-try-rules.html');
		writeFileSync(outputPath, html, 'utf8');
	}

	const durationSeconds = (performance.now() - start) / 1000;
	const reportMessage = outputPath === '' ? '' : `: ${ansis.underline(`file://${outputPath}`)}`;
	console.log(`${ansis.bold.green('✔')} Report generated in ${ansis.bold(durationSeconds.toFixed(2))}s${reportMessage}`);
};

/* v8 ignore start */
/**
 * Determines whether this module is the process entrypoint.
 * @returns Whether the current script should run the CLI.
 */
const isMain = (): boolean => {
	if (process.argv[1] === undefined || process.argv[1] === '') {
		return false;
	}
	try {
		const scriptPath = realpathSync(process.argv[1]);
		return scriptPath === import.meta.filename || scriptPath.endsWith('index.mjs');
	} catch {
		return false;
	}
};

if (isMain()) {
	try {
		await main();
	} catch (error) {
		if (error instanceof Error) {
			console.error(`\n${ansis.red.bold('✖')} ${error.message}`);
		} else {
			console.error(`\n${ansis.red.bold('✖')} Unknown error`, error);
		}
		process.exit(1);
	}
}
/* v8 ignore stop */
