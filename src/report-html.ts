import {type RuleResult} from './types.ts';

const TITLE = 'ESLint try rules';

/**
 * Escapes text for inclusion in HTML content.
 * @param text - Text to escape.
 * @returns Escaped text.
 */
const escapeHtml = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Generates a self-contained HTML report.
 * @param results - Rule results to include in the report.
 * @returns The complete HTML document.
 */
export const generateHtml = (results: RuleResult[]): string => {
	let totalErrors = 0;
	let totalWarnings = 0;
	let totalFixable = 0;

	const rows = results
		.map((result) => {
			totalErrors += result.errors;
			totalWarnings += result.warnings;
			totalFixable += result.fixable;
			const total = result.errors + result.warnings;
			const fixablePercent = total > 0 ? Math.round((result.fixable / total) * 100) : 0;
			const configText = escapeHtml(JSON.stringify(result.config ?? 'N/A'));
			let detailsRow = '';
			let toggleIcon = '<span style="color:#ccc;">&#x25B6;</span>';
			if (result.details.length > 0) {
				detailsRow = `<tr style="display:none;background:#f9f9f9;"><td colspan="8"><ul>${result.details.map((detail) => `<li><code>${escapeHtml(detail.filePath)}:${detail.line}:${detail.column}</code> - ${escapeHtml(detail.message)}</li>`).join('')}</ul></td></tr>`;
				toggleIcon =
					"<span style=\"cursor:pointer;\" onclick=\"const r=this.closest('tr').nextElementSibling;r.style.display=r.style.display==='none'?'table-row':'none';this.innerHTML=r.style.display==='none'?'&#x25B6;':'&#x25BC;'\">&#x25B6;</span>";
			}
			let statusIcon = '<span style="color:green;">&#x2714;</span>';
			if (result.errors > 0) {
				statusIcon = '<span style="color:red;">&#x2716;</span>';
			} else if (result.warnings > 0) {
				statusIcon = '<span style="color:orange;">&#x26A0;</span>';
			}
			return `<tr>
				<td>${toggleIcon} ${statusIcon} ${escapeHtml(result.ruleId)}</td>
				<td><code>${configText}</code></td>
				<td>${result.filesCount}</td>
				<td>${result.errors}</td>
				<td>${result.warnings}</td>
				<td style="font-weight:bold;">${total}</td>
				<td>${result.fixable}</td>
				<td>${fixablePercent}%</td>
			</tr>\n\t\t\t\t${detailsRow}`;
		})
		.join('\n\t\t\t\t');

	const totalIssues = totalErrors + totalWarnings;
	const totalFixablePercent = totalIssues > 0 ? Math.round((totalFixable / totalIssues) * 100) : 0;

	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<title>${TITLE}</title>
	<style>
		body { font-family: sans-serif; margin: 2rem; }
		table { border-collapse: collapse; width: 100%; }
		th, td { border: 1px solid #ddd; padding: 8px; text-align: right; vertical-align: top; }
		th:first-child, td:first-child, th:nth-child(2), td:nth-child(2) { text-align: left; }
		ul { margin: 0; padding-left: 20px; font-size: 0.9em; }
		tfoot { font-weight: bold; background: #eee; }
	</style>
</head>
<body>
	<h1>${TITLE}</h1>
	<table>
		<thead>
			<tr><th>Rule</th><th>Config</th><th>Files</th><th>Errors</th><th>Warnings</th><th>Total</th><th>Fixable</th><th>% Fix</th></tr>
		</thead>
		<tbody>
			${rows}
		</tbody>
		<tfoot>
			<tr>
				<td colspan="3">Totals</td>
				<td>${totalErrors}</td>
				<td>${totalWarnings}</td>
				<td>${totalIssues}</td>
				<td>${totalFixable}</td>
				<td>${totalFixablePercent}%</td>
			</tr>
		</tfoot>
	</table>
</body>
</html>`;
};
