import {mkdirSync} from 'node:fs';

import {afterEach, describe, expect, it} from 'vitest';

import {parseRulesFile} from '../src/rules.ts';
import {createWorkspace, removeWorkspace, writeWorkspaceFile} from './testWorkspace.ts';

const workspaces: string[] = [];

const makeWorkspace = (): string => {
	const workspace = createWorkspace();
	workspaces.push(workspace);
	return workspace;
};

afterEach(() => {
	for (const workspace of workspaces.splice(0)) {
		removeWorkspace(workspace);
	}
});

describe('parseRulesFile', () => {
	it('parses a plain JSON rules object', () => {
		const root = makeWorkspace();
		const filePath = writeWorkspaceFile(root, 'rules.json', '{"no-var":"error","no-console":["warn"]}');

		expect(parseRulesFile(filePath)).toEqual({
			'no-var': 'error',
			'no-console': ['warn'],
		});
	});

	it('parses JSONC with comments', () => {
		const root = makeWorkspace();
		const filePath = writeWorkspaceFile(root, 'rules.jsonc', '{ // candidate rules\n\t"curly": "error"\n}');

		expect(parseRulesFile(filePath)).toEqual({curly: 'error'});
	});

	it('rejects malformed JSON', () => {
		const root = makeWorkspace();
		const filePath = writeWorkspaceFile(root, 'broken.json', '{"curly": }');

		let thrown: unknown;
		try {
			parseRulesFile(filePath);
		} catch (error) {
			thrown = error;
		}

		expect(thrown).toBeInstanceOf(Error);
		expect((thrown as Error).message).toMatch(/^Failed to parse rules JSON: /u);
		expect((thrown as Error).message).toMatch(/JSON/u);
	});

	it('rejects a valid JSON document with an invalid shape', () => {
		const root = makeWorkspace();
		const filePath = writeWorkspaceFile(root, 'invalid.json', '["curly"]');

		let thrown: unknown;
		try {
			parseRulesFile(filePath);
		} catch (error) {
			thrown = error;
		}

		expect(thrown).toBeInstanceOf(Error);
		expect((thrown as Error).message).toMatch(/^Invalid rules format: /u);
		expect((thrown as Error).message).toContain('expected record');
		expect((thrown as Error).message).toContain('received array');
	});

	it('propagates file system errors unchanged', () => {
		const root = makeWorkspace();
		mkdirSync(`${root}/empty`);

		expect(() => parseRulesFile(`${root}/missing.json`)).toThrow(/ENOENT/u);
	});
});
