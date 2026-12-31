import ansis from 'ansis';

import {type MessageDetail, type RuleResult, type SortOption} from './types.ts';

/**
 * Sorts rule results by rule identifier.
 * @param first - First result.
 * @param second - Second result.
 * @returns Comparison result.
 */
const sortByRuleId = (first: RuleResult, second: RuleResult): number => first.ruleId.localeCompare(second.ruleId);

/**
 * Sorts rule results by total severity, then by rule identifier.
 * @param first - First result.
 * @param second - Second result.
 * @returns Comparison result.
 */
const sortBySeverity = (first: RuleResult, second: RuleResult): number => {
	const totalFirst = first.errors + first.warnings;
	const totalSecond = second.errors + second.warnings;
	if (totalFirst !== totalSecond) {
		return totalSecond - totalFirst;
	}
	return sortByRuleId(first, second);
};

/**
 * Sorts message details by file path.
 * @param first - First detail.
 * @param second - Second detail.
 * @returns Comparison result.
 */
const sortByFilePath = (first: MessageDetail, second: MessageDetail): number => first.filePath.localeCompare(second.filePath);

/**
 * Prints a detailed console report and summary table.
 * @param results - Rule results to print.
 * @param sortOption - Sort order for rule results.
 */
export const printConsoleReport = (results: RuleResult[], sortOption: SortOption): void => {
	const finalResults = [...results].toSorted((first, second) => (sortOption === 'severity' ? sortBySeverity(first, second) : sortByRuleId(first, second)));
	let totalErrors = 0;
	let totalWarnings = 0;
	let totalFixable = 0;
	const uniqueFiles = new Set<string>();

	for (const result of finalResults) {
		totalErrors += result.errors;
		totalWarnings += result.warnings;
		totalFixable += result.fixable;
		for (const detail of result.details) {
			uniqueFiles.add(detail.filePath);
		}
		const sortedDetails = result.details.toSorted(sortByFilePath);
		const total = result.errors + result.warnings;
		const stats = [`${result.filesCount} files`];
		let icon = ansis.green('✔');
		if (result.errors > 0) {
			stats.push(ansis.red(`${result.errors} errors`));
			icon = ansis.red('✖');
		}
		if (result.warnings > 0) {
			stats.push(ansis.yellow(`${result.warnings} warnings`));
			if (result.errors === 0) {
				icon = ansis.yellow('⚠');
			}
		}
		if (result.fixable > 0) {
			const fixablePercent = Math.round((result.fixable / total) * 100);
			stats.push(ansis.green(`${result.fixable} fixable (${fixablePercent}%)`));
		}
		console.log(`\n${icon} ${ansis.bold(result.ruleId)} (${stats.join(' | ')})`);
		for (const detail of sortedDetails) {
			console.log(
				`${ansis.blue(detail.filePath)}:${ansis.magenta(String(detail.line))}:${ansis.magenta(String(detail.column))} ${ansis.dim('-')} ${detail.message}`,
			);
		}
	}

	console.log(`\n${ansis.bold('Summary by Rule')}`);
	const maxRuleIdLength = Math.max(...finalResults.map((result) => result.ruleId.length), 4) + 2;
	const header = `${ansis.bold('Rule'.padEnd(maxRuleIdLength))} | ${ansis.bold('Errors'.padStart(8))} | ${ansis.bold('Warnings'.padStart(8))} | ${ansis.bold('Total'.padStart(8))} | ${ansis.bold('Fixable'.padStart(8))} | ${ansis.bold('% Fix'.padStart(6))} | ${ansis.bold('Files'.padStart(8))}`;
	const separator = '-'.repeat(maxRuleIdLength + 3 + 8 + 3 + 8 + 3 + 8 + 3 + 8 + 3 + 6 + 3 + 8);
	console.log(header);
	console.log(separator);

	for (const result of finalResults) {
		let icon = ansis.green('✔');
		if (result.errors > 0) {
			icon = ansis.red('✖');
		} else if (result.warnings > 0) {
			icon = ansis.yellow('⚠');
		}
		let statusCharacter = '✔';
		if (result.errors > 0) {
			statusCharacter = '✖';
		} else if (result.warnings > 0) {
			statusCharacter = '⚠';
		}
		const ruleIdText = `${statusCharacter} ${result.ruleId}`;
		const paddedRuleId = `${icon} ${result.ruleId}${' '.repeat(Math.max(0, maxRuleIdLength - ruleIdText.length))}`;
		const errors = String(result.errors).padStart(8);
		const warnings = String(result.warnings).padStart(8);
		const totalCount = result.errors + result.warnings;
		const total = String(totalCount).padStart(8);
		const fixable = String(result.fixable).padStart(8);
		const percent = `${totalCount > 0 ? Math.round((result.fixable / totalCount) * 100) : 0}%`.padStart(6);
		const files = String(result.filesCount).padStart(8);
		console.log(
			`${paddedRuleId} | ${result.errors > 0 ? ansis.red(errors) : errors} | ${result.warnings > 0 ? ansis.yellow(warnings) : warnings} | ${totalCount > 0 ? ansis.bold(total) : total} | ${result.fixable > 0 ? ansis.green(fixable) : fixable} | ${percent} | ${files}`,
		);
	}
	console.log(separator);

	const totalIssues = totalErrors + totalWarnings;
	const totalFixablePercent = totalIssues > 0 ? Math.round((totalFixable / totalIssues) * 100) : 0;
	console.log(
		`${ansis.bold('Totals'.padEnd(maxRuleIdLength))} | ${ansis.red.bold(String(totalErrors).padStart(8))} | ${ansis.yellow.bold(String(totalWarnings).padStart(8))} | ${ansis.bold(String(totalIssues).padStart(8))} | ${ansis.green.bold(String(totalFixable).padStart(8))} | ${ansis.bold(`${totalFixablePercent}%`.padStart(6))} | ${ansis.bold(String(uniqueFiles.size).padStart(8))}\n`,
	);
};
