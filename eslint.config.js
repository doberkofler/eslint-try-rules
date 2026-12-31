import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import jsdoc from 'eslint-plugin-jsdoc';
import regexp from 'eslint-plugin-regexp';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{
		ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'eslint-try-rules.html'],
	},
	js.configs.recommended,
	...tseslint.configs.strictTypeChecked,
	...tseslint.configs.stylisticTypeChecked,
	regexp.configs['flat/recommended'],
	unicorn.configs.recommended,
	jsdoc.configs['flat/recommended-typescript'],
	{
		languageOptions: {
			globals: globals.node,
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
		rules: {
			'@typescript-eslint/consistent-type-definitions': ['error', 'type'],
			'@typescript-eslint/consistent-type-imports': ['error', {prefer: 'type-imports', fixStyle: 'inline-type-imports'}],
			'@typescript-eslint/restrict-template-expressions': ['error', {allowNumber: true, allowNullish: true}],
			'jsdoc/require-param-type': 'off',
			'jsdoc/require-returns-type': 'off',
			'unicorn/filename-case': 'off',
			'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
			'unicorn/no-exports-in-scripts': 'off',
			'unicorn/no-process-exit': 'off',
			'unicorn/single-line-block-comment-style': 'off',
		},
	},
	{
		files: ['tests/**/*.ts'],
		...vitest.configs.recommended,
		rules: {
			...vitest.configs.recommended.rules,
			'@typescript-eslint/no-empty-function': 'off',
			'jsdoc/require-jsdoc': 'off',
			'unicorn/no-null': 'off',
			'unicorn/no-top-level-assignment-in-function': 'off',
		},
	},
	{
		files: ['**/*.js'],
		...tseslint.configs.disableTypeChecked,
	},
);
