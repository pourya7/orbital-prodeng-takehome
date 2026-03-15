export interface SourceJumpTarget {
	filename?: string;
	page?: number;
}

export interface ParsedCitation {
	id: string;
	filename: string;
	page?: number;
	locator: string;
}

export interface ParsedAssistantContent {
	body: string;
	citations: ParsedCitation[];
}

const EMPTY_PARSED_CONTENT = (content: string): ParsedAssistantContent => ({
	body: content,
	citations: extractInlineCitations(content),
});

const SOURCES_HEADER_PATTERN = /^\s{0,3}(?:\*\*)?sources:(?:\*\*)?\s*$/i;
const STRUCTURED_CITATION_PATTERN =
	/^\s*[-*]\s*(.+?\.pdf)\s*\|\s*page\s+(\d+)\s*\|\s*(.+?)\s*$/i;
const INLINE_CITATION_PATTERN =
	/([A-Za-z0-9][^\n|]{0,120}?\.pdf)\s*(?:\||,|\u2014|\u2013|-)?\s*page\s+(\d+)\s*(?:\||,|\u2014|\u2013|-)?\s*((?:section|clause|paragraph|schedule|exhibit)\s+[A-Za-z0-9.()/-]+)/gi;

function cleanCitationValue(value: string): string {
	return value.replace(/^[\s:;,-]+|[\s:;,-]+$/g, "").trim();
}

function parseStructuredCitationLine(line: string): ParsedCitation | null {
	const match = line.match(STRUCTURED_CITATION_PATTERN);
	if (!match) {
		return null;
	}

	const filename = cleanCitationValue(match[1] ?? "");
	const pageText = match[2];
	const locator = cleanCitationValue(match[3] ?? "");
	if (!filename || !pageText || !locator) {
		return null;
	}

	const page = Number.parseInt(pageText, 10);
	const id = `${filename.toLowerCase()}::${page}::${locator.toLowerCase()}`;
	return { id, filename, page, locator };
}

function findTrailingSourcesHeaderIndex(lines: string[]): number {
	for (let index = lines.length - 1; index >= 0; index -= 1) {
		if (SOURCES_HEADER_PATTERN.test(lines[index]?.trim() ?? "")) {
			return index;
		}
	}

	return -1;
}

function extractInlineCitations(content: string): ParsedCitation[] {
	const citations = new Map<string, ParsedCitation>();

	for (const match of content.matchAll(INLINE_CITATION_PATTERN)) {
		const filename = cleanCitationValue(match[1] ?? "");
		const pageText = match[2];
		const locator = cleanCitationValue(match[3] ?? "");
		if (!filename || !pageText || !locator) {
			continue;
		}

		const page = Number.parseInt(pageText, 10);
		const id = `${filename.toLowerCase()}::${page}::${locator.toLowerCase()}`;
		citations.set(id, { id, filename, page, locator });
	}

	return [...citations.values()];
}

export function parseAssistantContent(content: string): ParsedAssistantContent {
	const lines = content.split("\n");
	const headerIndex = findTrailingSourcesHeaderIndex(lines);

	if (headerIndex === -1) {
		return EMPTY_PARSED_CONTENT(content);
	}

	const bodyLines = lines.slice(0, headerIndex);
	const candidateLines = lines.slice(headerIndex + 1);
	const citations = new Map<string, ParsedCitation>();
	let sawCitationLine = false;

	for (const line of candidateLines) {
		const trimmed = line.trim();
		if (!trimmed) {
			continue;
		}

		const citation = parseStructuredCitationLine(trimmed);
		if (!citation) {
			return EMPTY_PARSED_CONTENT(content);
		}

		sawCitationLine = true;
		citations.set(citation.id, citation);
	}

	if (!sawCitationLine) {
		return EMPTY_PARSED_CONTENT(content);
	}

	return {
		body: bodyLines.join("\n").trimEnd(),
		citations: [...citations.values()],
	};
}