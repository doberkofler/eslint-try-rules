import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

export const createWorkspace = (): string => mkdtempSync(path.join(tmpdir(), 'eslint-try-rules-'));

export const writeWorkspaceFile = (root: string, relativePath: string, contents: string): string => {
	const filePath = path.join(root, relativePath);
	mkdirSync(path.dirname(filePath), {recursive: true});
	writeFileSync(filePath, contents, 'utf8');
	return filePath;
};

export const removeWorkspace = (root: string): void => {
	rmSync(root, {recursive: true, force: true});
};
