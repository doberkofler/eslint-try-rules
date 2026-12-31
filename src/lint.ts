import path from 'node:path';

import cliProgress from 'cli-progress';
import {ESLint, type Linter} from 'eslint';
import {glob} from 'tinyglobby';

import {type MessageDetail, type RuleResult, type Rules} from './types.ts';

const LINT_EXTENSIONS = '{js,mjs,cjs,ts,mts,cts,tsx,jsx}';

/**
 * Creates a rule filter selecting only rules being tested.
 * @param rules - Rules being tested.
 * @returns Predicate accepting messages for tested rules.
 */
const createRuleFilter =
	(rules: Rules): ((rule: {ruleId: string}) => boolean) =>
	({ruleId}) =>
		Object.hasOwn(rules, ruleId);

/**
 * Converts raw ESLint results into per-rule summaries.
 * @param cwd - Working directory for relative file paths.
 * @param rules - Rules being tested.
 * @param results - Raw ESLint results.
 * @returns Aggregated results grouped by rule.
 */
const processResults = (cwd: string, rules: Rules, results: ESLint.LintResult[]): RuleResult[] => {
	const ruleMap = new Map<string, RuleResult>();
	for (const [ruleId, config] of Object.entries(rules)) {
		ruleMap.set(ruleId, {
			ruleId,
			config,
			errors: 0,
			warnings: 0,
			fixable: 0,
			filesCount: 0,
			details: [],
		});
	}

	for (const result of results) {
		for (const message of result.messages) {
			const ruleId = message.ruleId ?? 'unknown';
			let ruleResult = ruleMap.get(ruleId);
			if (!ruleResult) {
				ruleResult = {
					ruleId,
					config: 'unknown',
					errors: 0,
					warnings: 0,
					fixable: 0,
					filesCount: 0,
					details: [],
				};
				ruleMap.set(ruleId, ruleResult);
			}
			if (message.severity === 2) {
				ruleResult.errors += 1;
			} else {
				ruleResult.warnings += 1;
			}
			if (message.fix !== undefined) {
				ruleResult.fixable += 1;
			}
			const detail: MessageDetail = {
				filePath: path.relative(cwd, result.filePath),
				line: message.line,
				column: message.column,
				message: message.message,
			};
			ruleResult.details.push(detail);
		}
	}

	const finalResults = ruleMap.values().toArray();
	for (const result of finalResults) {
		result.filesCount = new Set(result.details.map((detail) => detail.filePath)).size;
	}
	return finalResults;
};

/**
 * Runs ESLint using only the supplied candidate rules.
 * @param cwd - Working directory for configuration and file discovery.
 * @param rules - Rules to test.
 * @param patterns - File, directory, or glob patterns to lint.
 * @param configFile - Optional ESLint configuration file path.
 * @param isSilent - Whether to suppress progress messages.
 * @returns Aggregated results grouped by rule.
 */
export const runLint = async (cwd: string, rules: Rules, patterns: string[], configFile?: string, isSilent?: boolean): Promise<RuleResult[]> => {
	const eslint = new ESLint({
		cwd,
		cache: false,
		overrideConfigFile: configFile,
		overrideConfig: [{rules: rules as Linter.RulesRecord}],
		ruleFilter: createRuleFilter(rules),
	});

	if (isSilent !== true) {
		console.log('Searching for files...');
	}
	const allFiles = await glob(
		patterns.map((pattern) => {
			if (pattern === '.') {
				return `**/*.${LINT_EXTENSIONS}`;
			}
			if (!pattern.includes('*') && !pattern.includes('?') && !pattern.includes('[') && !pattern.includes('{')) {
				return path.join(pattern, `**/*.${LINT_EXTENSIONS}`);
			}
			return pattern;
		}),
		{
			cwd,
			ignore: ['**/node_modules/**', '**/dist/**', '**/coverage/**'],
			absolute: true,
		},
	);
	const filesToLint: string[] = [];
	for (const file of allFiles) {
		if (!(await eslint.isPathIgnored(file))) {
			filesToLint.push(file);
		}
	}
	if (filesToLint.length === 0) {
		if (isSilent !== true) {
			console.log('No files found to lint.');
		}
		return [];
	}

	const progressBar = new cliProgress.SingleBar({
		format: 'Linting | {bar} | {percentage}% | {value}/{total} Files | ETA: {eta}s',
		barCompleteChar: '█',
		barIncompleteChar: '░',
		hideCursor: true,
	});
	if (isSilent !== true) {
		progressBar.start(filesToLint.length, 0);
	}

	const allResults: ESLint.LintResult[] = [];
	const chunkSize = 10;
	for (let index = 0; index < filesToLint.length; index += chunkSize) {
		const chunk = filesToLint.slice(index, index + chunkSize);
		const chunkResults = await eslint.lintFiles(chunk);
		allResults.push(...chunkResults);
		if (isSilent !== true) {
			progressBar.update(Math.min(index + chunkSize, filesToLint.length));
		}
	}
	if (isSilent !== true) {
		progressBar.stop();
	}
	return processResults(cwd, rules, allResults);
};
