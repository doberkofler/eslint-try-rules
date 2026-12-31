import {stripVTControlCharacters} from 'node:util';

import {afterEach, describe, expect, it, vi} from 'vitest';

import {printConsoleReport} from '../src/report-console.ts';
import {type RuleResult} from '../src/types.ts';

const createResult = ({ruleId, ...overrides}: Partial<RuleResult> & Pick<RuleResult, 'ruleId'>): RuleResult => ({
	ruleId,
	config: 'error',
	errors: 0,
	warnings: 0,
	fixable: 0,
	filesCount: 0,
	details: [],
	...overrides,
});

const captureReport = (results: RuleResult[], sortOption: 'rule' | 'severity'): string[] => {
	const lines: string[] = [];
	vi.spyOn(console, 'log').mockImplementation((...consoleArguments: unknown[]) => {
		lines.push(stripVTControlCharacters(String(consoleArguments[0])));
	});
	printConsoleReport(results, sortOption);
	return lines;
};

afterEach(() => {
	vi.restoreAllMocks();
});

describe('printConsoleReport', () => {
	const results: RuleResult[] = [
		createResult({
			ruleId: 'z-rule',
			errors: 1,
			warnings: 1,
			fixable: 1,
			filesCount: 2,
			details: [
				{filePath: 'b.ts', line: 2, column: 3, message: 'second message'},
				{filePath: 'a.ts', line: 1, column: 2, message: 'first message'},
				{filePath: 'a.ts', line: undefined, column: undefined, message: 'unknown location'},
			],
		}),
		createResult({
			ruleId: 'a-rule',
			warnings: 2,
			filesCount: 1,
			details: [{filePath: 'c.ts', line: 5, column: 6, message: 'warning message'}],
		}),
		createResult({
			ruleId: 'm-heavy',
			errors: 3,
			filesCount: 1,
			details: [{filePath: 'd.ts', line: 7, column: 8, message: 'heavy error'}],
		}),
		createResult({
			ruleId: 'clean',
		}),
	];

	it('prints details, statuses, summary table and totals sorted by rule', () => {
		const lines = captureReport(results, 'rule');
		const output = lines.join('\n');

		expect(output).toContain('✖ z-rule (2 files | 1 errors | 1 warnings | 1 fixable (50%))');
		expect(output).toContain('✖ m-heavy (1 files | 3 errors)');
		expect(output).toContain('⚠ a-rule (1 files | 2 warnings)');
		expect(output).toContain('✔ clean (0 files)');
		expect(output).toContain('a.ts:undefined:undefined - unknown location');
		expect(output).toContain('a.ts:1:2 - first message');
		expect(output).toContain('b.ts:2:3 - second message');
		expect(output.indexOf('a.ts:1:2 - first message')).toBeLessThan(output.indexOf('b.ts:2:3 - second message'));
		expect(output).toContain('Summary by Rule');
		expect(output).toContain('Totals');
		expect(lines.at(-1)).toMatch(/Totals\s+\|\s+4\s+\|\s+3\s+\|\s+7\s+\|\s+1\s+\|\s+14%\s+\|\s+4/u);

		const summaryIndex = lines.findIndex((line) => line.includes('Summary by Rule'));
		const summaryLines = lines.slice(summaryIndex + 3, summaryIndex + 7);
		expect(summaryLines.map((line) => line.split(' | ', 1)[0]?.trim().slice(2))).toEqual(['a-rule', 'clean', 'm-heavy', 'z-rule']);
	});

	it('sorts by severity with rule identifier tie-breaking', () => {
		const lines = captureReport(results, 'severity');
		const summaryIndex = lines.findIndex((line) => line.includes('Summary by Rule'));
		const summaryLines = lines.slice(summaryIndex + 3, summaryIndex + 7);

		expect(summaryLines.map((line) => line.split(' | ', 1)[0]?.trim().slice(2))).toEqual(['m-heavy', 'a-rule', 'z-rule', 'clean']);
	});

	it('reports zero totals for a clean result', () => {
		const lines = captureReport([createResult({ruleId: 'clean'})], 'rule');

		expect(lines.join('\n')).toContain('✔ clean (0 files)');
		expect(lines.at(-1)).toMatch(/Totals\s+\|\s+0\s+\|\s+0\s+\|\s+0\s+\|\s+0\s+\|\s+0%\s+\|\s+0/u);
	});
});
