import {afterEach, describe, expect, it, vi} from 'vitest';

import {runLint} from '../src/lint.ts';
import {type Rules} from '../src/types.ts';
import {createWorkspace, removeWorkspace, writeWorkspaceFile} from './testWorkspace.ts';

const workspaces: string[] = [];

const makeWorkspace = (): string => {
	const workspace = createWorkspace();
	workspaces.push(workspace);
	return workspace;
};

const createLintWorkspace = (): {root: string; configFile: string} => {
	const root = makeWorkspace();
	const configFile = writeWorkspaceFile(root, 'eslint.config.mjs', "export default [{ignores: ['ignored.js', 'eslint.config.mjs']}];\n");
	writeWorkspaceFile(root, 'src/a.js', 'var first = 1;\nconsole.log(first);\n');
	writeWorkspaceFile(root, 'src/b.js', 'var second = 2;\nconsole.log(second);\n');
	writeWorkspaceFile(root, 'src/malformed.js', 'const = ;\n');
	writeWorkspaceFile(root, 'ignored.js', 'var ignored = 1;\n');
	return {root, configFile};
};

const rules: Rules = {
	'no-var': 'error',
	'no-console': 'warn',
	semi: ['error', 'always'],
};

afterEach(() => {
	vi.restoreAllMocks();
	for (const workspace of workspaces.splice(0)) {
		removeWorkspace(workspace);
	}
});

describe('runLint', () => {
	it('aggregates errors, warnings, fixable messages, and unknown-rule parse errors', async () => {
		const {root, configFile} = createLintWorkspace();
		vi.spyOn(console, 'log').mockImplementation(() => {});

		const results = await runLint(root, rules, ['.'], configFile, true);
		const byRule = new Map(results.map((result) => [result.ruleId, result]));

		expect(results.map((result) => result.ruleId)).toEqual(['no-var', 'no-console', 'semi', 'unknown']);

		const noVariable = byRule.get('no-var');
		expect(noVariable).toMatchObject({
			config: 'error',
			errors: 2,
			warnings: 0,
			fixable: 2,
			filesCount: 2,
		});
		expect(noVariable?.details).toHaveLength(2);
		expect(noVariable?.details.map((detail) => detail.filePath).toSorted((first, second) => first.localeCompare(second))).toEqual(['src/a.js', 'src/b.js']);
		expect(noVariable?.details[0]).toMatchObject({line: 1, column: 1});
		expect(noVariable?.details[0]?.message).toContain('Unexpected var');

		expect(byRule.get('no-console')).toMatchObject({
			config: 'warn',
			errors: 0,
			warnings: 2,
			fixable: 0,
			filesCount: 2,
		});

		expect(byRule.get('semi')).toMatchObject({
			config: ['error', 'always'],
			errors: 0,
			warnings: 0,
			fixable: 0,
			filesCount: 0,
		});

		expect(byRule.get('unknown')).toMatchObject({
			config: 'unknown',
			errors: 1,
			warnings: 0,
			fixable: 0,
			filesCount: 1,
		});
		expect(byRule.get('unknown')?.details[0]?.filePath).toBe('src/malformed.js');
	});

	it('expands directory and glob patterns and filters ignored files', async () => {
		const {root, configFile} = createLintWorkspace();
		vi.spyOn(console, 'log').mockImplementation(() => {});
		const onlyErrorRules: Rules = {'no-var': 'error'};

		const directoryResults = await runLint(root, onlyErrorRules, ['src'], configFile, true);
		const globResults = await runLint(root, onlyErrorRules, ['src/**/*.js'], configFile, true);

		expect(directoryResults[0]).toMatchObject({errors: 2, filesCount: 2});
		expect(globResults[0]).toMatchObject({errors: 2, filesCount: 2});
		expect(directoryResults[0]?.details.some((detail) => detail.filePath === 'ignored.js')).toBe(false);
	});

	it('reports no matches in verbose and silent modes', async () => {
		const {root, configFile} = createLintWorkspace();
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

		await expect(runLint(root, rules, ['src/**/*.ts'], configFile)).resolves.toEqual([]);
		expect(consoleSpy).toHaveBeenNthCalledWith(1, 'Searching for files...');
		expect(consoleSpy).toHaveBeenNthCalledWith(2, 'No files found to lint.');
		consoleSpy.mockClear();

		await expect(runLint(root, rules, ['src/**/*.ts'], configFile, true)).resolves.toEqual([]);
		expect(consoleSpy).not.toHaveBeenCalled();
	});

	it('shows progress for a non-silent lint run', async () => {
		const {root, configFile} = createLintWorkspace();
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

		const results = await runLint(root, {'no-var': 'error'}, ['src'], configFile);

		expect(results[0]).toMatchObject({errors: 2, filesCount: 2});
	});
});
