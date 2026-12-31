import {readFileSync} from 'node:fs';
import path from 'node:path';

import stripJsonComments from 'strip-json-comments';
import {z} from 'zod';

import {type Rules} from './types.ts';

/** Runtime schema for the rules file. */
const RulesSchema = z.record(z.string(), z.unknown());

/**
 * Parses an ESLint rules file in JSON or JSONC format.
 * @param filePath - Path to the rules file.
 * @returns The parsed rules keyed by rule identifier.
 * @throws {Error} If the file cannot be read, parsed, or validated as a rules object.
 */
export const parseRulesFile = (filePath: string): Rules => {
	try {
		const content = readFileSync(path.resolve(filePath), 'utf8');
		const json: unknown = JSON.parse(stripJsonComments(content));
		return RulesSchema.parse(json);
	} catch (error) {
		if (error instanceof z.ZodError) {
			throw new Error(`Invalid rules format: ${error.message}`, {cause: error});
		}
		if (error instanceof SyntaxError) {
			throw new Error(`Failed to parse rules JSON: ${error.message}`, {cause: error});
		}
		throw error;
	}
};
