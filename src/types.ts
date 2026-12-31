/** Rules keyed by ESLint rule identifier with their unvalidated configuration. */
export type Rules = Record<string, unknown>;

/** Supported console report sort orders. */
export type SortOption = 'rule' | 'severity';

/** Supported report output destinations. */
export type OutputOption = 'console' | 'html' | 'both';

/** A single ESLint message included in a report. */
export type MessageDetail = {
	/** Path relative to the lint working directory. */
	filePath: string;
	/** One-based line number, when reported by ESLint. */
	line: number | undefined;
	/** One-based column number, when reported by ESLint. */
	column: number | undefined;
	/** Human-readable ESLint message. */
	message: string;
};

/** Aggregated lint findings for one rule. */
export type RuleResult = {
	/** ESLint rule identifier. */
	ruleId: string;
	/** Configured rule entry, or `"unknown"` for an unexpected rule result. */
	config: unknown;
	/** Number of reported errors. */
	errors: number;
	/** Number of reported warnings. */
	warnings: number;
	/** Number of reported messages with an available automatic fix. */
	fixable: number;
	/** Number of distinct files containing messages for this rule. */
	filesCount: number;
	/** Individual message details. */
	details: MessageDetail[];
};
