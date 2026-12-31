import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {stripVTControlCharacters} from 'node:util';

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {main} from '../src/index.ts';
import {createWorkspace, removeWorkspace, writeWorkspaceFile} from './testWorkspace.ts';

const originalArgv = process.argv;
const originalCwd = process.cwd();
let workspace = '';

const configureCliWorkspace = (): void => {
	writeWorkspaceFile(workspace, 'eslint.config.mjs', "export default [{ignores: ['eslint.config.mjs', 'ignored.js']}];\n");
	writeWorkspaceFile(workspace, 'rules.jsonc', '{ // test rules\n\t"no-var": "error",\n\t"no-console": "warn"\n}\n');
	writeWorkspaceFile(workspace, 'rules.json', '{"no-var":"error"}');
	writeWorkspaceFile(workspace, 'src/a.js', 'var first = 1;\nconsole.log(first);\n');
	writeWorkspaceFile(workspace, 'ignored.js', 'var ignored = 1;\n');
};

const setCliArguments = (...commandArguments: string[]): void => {
	process.argv = ['node', 'eslint-try-rules', ...commandArguments];
};

const captureConsole = (): {lines: string[]; errors: unknown[][]} => {
	const lines: string[] = [];
	const errors: unknown[][] = [];
	vi.spyOn(console, 'log').mockImplementation((...consoleArguments: unknown[]) => {
		lines.push(stripVTControlCharacters(String(consoleArguments[0])));
	});
	vi.spyOn(console, 'error').mockImplementation((...consoleArguments: unknown[]) => {
		errors.push(consoleArguments);
	});
	return {lines, errors};
};

beforeEach(() => {
	workspace = createWorkspace();
	configureCliWorkspace();
	process.chdir(workspace);
});

afterEach(() => {
	process.argv = originalArgv;
	process.chdir(originalCwd);
	vi.restoreAllMocks();
	removeWorkspace(workspace);
});

describe('main', () => {
	it('runs the CLI with defaults, silent mode, and both report outputs', async () => {
		const {lines} = captureConsole();
		setCliArguments('src', '--rules', 'rules.jsonc', '--silent');

		await main();

		expect(existsSync(path.join(workspace, 'eslint-try-rules.html'))).toBe(true);
		const html = readFileSync(path.join(workspace, 'eslint-try-rules.html'), 'utf8');
		expect(html).toContain('no-var');
		expect(html).toContain('no-console');
		expect(lines.some((line) => line.includes('Summary by Rule'))).toBe(true);
		expect(lines.some((line) => line.includes('Starting eslint-try-rules'))).toBe(false);
		expect(lines.at(-1)).toContain('Report generated in');
		expect(lines.at(-1)).toContain('file://');
	});

	it('supports console-only output, verbose progress, severity sorting, and an explicit config', async () => {
		const {lines} = captureConsole();
		vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
		setCliArguments('nomatch/**/*.ts', '--rules', 'rules.json', '--sort', 'severity', '--output', 'console', '--config', 'eslint.config.mjs');

		await main();

		expect(existsSync(path.join(workspace, 'eslint-try-rules.html'))).toBe(false);
		const output = lines.join('\n');
		expect(output).toContain('Starting eslint-try-rules for 1 rules');
		expect(output).toContain('Searching for files...');
		expect(output).toContain('No files found to lint.');
		expect(output).toContain('Summary by Rule');
		expect(lines.at(-1)).toContain('Report generated in');
		expect(lines.at(-1)).not.toContain('file://');
	});

	it('supports HTML-only output', async () => {
		const {lines} = captureConsole();
		setCliArguments('src', '--rules', 'rules.json', '--output', 'html', '--silent');

		await main();

		expect(existsSync(path.join(workspace, 'eslint-try-rules.html'))).toBe(true);
		expect(lines.some((line) => line.includes('Summary by Rule'))).toBe(false);
	});

	it('rejects an invalid sort option', async () => {
		captureConsole();
		setCliArguments('src', '--rules', 'rules.json', '--sort', 'alphabetical');

		await expect(main()).rejects.toThrow('Invalid sort option. Use "rule" or "severity".');
	});

	it('rejects an invalid output option', async () => {
		captureConsole();
		setCliArguments('src', '--rules', 'rules.json', '--output', 'xml');

		await expect(main()).rejects.toThrow('Invalid output option. Use "console", "html" or "both".');
	});

	it('propagates rules-file errors', async () => {
		captureConsole();
		setCliArguments('src', '--rules', 'missing.json');

		await expect(main()).rejects.toThrow(/ENOENT/u);
	});
});
