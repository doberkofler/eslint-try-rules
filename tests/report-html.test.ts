import {describe, expect, it} from 'vitest';

import {generateHtml} from '../src/report-html.ts';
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

describe('generateHtml', () => {
	it('renders escaping, details, status icons, percentages, and totals', () => {
		const results: RuleResult[] = [
			createResult({
				ruleId: 'rule<&>',
				config: ['error', {label: '<x>&'}],
				errors: 2,
				warnings: 1,
				fixable: 2,
				filesCount: 2,
				details: [
					{filePath: '<path>&.ts', line: 1, column: 2, message: '<message>&'},
					{filePath: 'other.ts', line: 3, column: 4, message: 'other'},
				],
			}),
			createResult({
				ruleId: 'warning-rule',
				config: null,
				warnings: 2,
				filesCount: 1,
			}),
			createResult({
				ruleId: 'clean-rule',
				config: 'off',
			}),
		];

		const html = generateHtml(results);

		expect(html).toContain('<title>ESLint try rules</title>');
		expect(html).toContain('rule&lt;&amp;&gt;');
		expect(html).toContain('["error",{"label":"&lt;x&gt;&amp;"}]');
		expect(html).toContain('<code>&lt;path&gt;&amp;.ts:1:2</code> - &lt;message&gt;&amp;');
		expect(html).toContain('<li><code>other.ts:3:4</code> - other</li>');
		expect(html).toContain('style="cursor:pointer;"');
		expect(html).toContain('<span style="color:#ccc;">&#x25B6;</span>');
		expect(html).toContain('<span style="color:red;">&#x2716;</span>');
		expect(html).toContain('<span style="color:orange;">&#x26A0;</span>');
		expect(html).toContain('<span style="color:green;">&#x2714;</span>');
		expect(html).toContain('<code>"N/A"</code>');
		expect(html).toContain('<td>67%</td>');
		expect(html).toContain('<td>0%</td>');
		expect(html).toContain('<td>40%</td>');
		expect(html).toContain('<td colspan="3">Totals</td>');
		expect(html).toMatch(/<td>2<\/td>\s*<td>3<\/td>\s*<td>5<\/td>\s*<td>2<\/td>\s*<td>40%<\/td>/u);
	});

	it('renders an empty report', () => {
		const html = generateHtml([]);

		expect(html).toContain('<tbody>\n\t\t\t\n\t\t</tbody>');
		expect(html).toMatch(/<td>0<\/td>\s*<td>0<\/td>\s*<td>0<\/td>\s*<td>0<\/td>\s*<td>0%<\/td>/u);
	});
});
