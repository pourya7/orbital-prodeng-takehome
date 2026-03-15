import { useState } from "react";
import {
	AlertTriangle,
	ArrowRight,
	CheckCircle,
	ShieldAlert,
	X,
} from "lucide-react";
import type { ParsedCitation, SourceJumpTarget } from "../lib/citations";

interface CitationBarProps {
	count: number;
	citations: ParsedCitation[];
	onJumpToSource?: (target: SourceJumpTarget) => void;
}

interface CitationToneConfig {
	borderClass: string;
	backgroundClass: string;
	captionClass: string;
	titleClass: string;
	descriptionClass: string;
	fallbackClass: string;
	label: string;
	description: string;
	icon: typeof CheckCircle;
	rowTint: "emerald" | "amber";
}

const CITATION_TONES: Record<"emerald" | "amber", CitationToneConfig> = {
	emerald: {
		borderClass: "border-emerald-200",
		backgroundClass: "bg-emerald-50/90",
		captionClass: "text-emerald-700/80",
		titleClass: "text-emerald-800",
		descriptionClass: "text-emerald-700",
		fallbackClass: "border-emerald-200/80 bg-white/50 text-emerald-800",
		label: "Grounded answer with direct document references.",
		description: "cited",
		icon: CheckCircle,
		rowTint: "emerald",
	},
	amber: {
		borderClass: "border-amber-200",
		backgroundClass: "bg-amber-50/90",
		captionClass: "text-amber-800/80",
		titleClass: "text-amber-900",
		descriptionClass: "text-amber-800",
		fallbackClass: "border-amber-200/80 bg-white/50 text-amber-900",
		label: "Partially grounded answer. Check the cited passages before relying on it.",
		description: "cited — verify",
		icon: ShieldAlert,
		rowTint: "amber",
	},
};

function CitationRows({
	citations,
	onJumpToSource,
	tint,
}: {
	citations: ParsedCitation[];
	onJumpToSource?: (target: SourceJumpTarget) => void;
	tint: "emerald" | "amber";
}) {
	const dividerClass =
		tint === "emerald"
			? "divide-emerald-200/70 border-emerald-200/80"
			: "divide-amber-200/70 border-amber-200/80";
	const buttonClass =
		tint === "emerald"
			? "border-emerald-200 text-emerald-700 hover:bg-emerald-100"
			: "border-amber-200 text-amber-700 hover:bg-amber-100";

	if (citations.length === 0) {
		return null;
	}

	return (
		<div className={`divide-y border-t bg-white/50 ${dividerClass}`}>
			{citations.map((citation) => (
				<div key={citation.id} className="flex items-center gap-3 px-3 py-2.5">
					<div className="min-w-0 flex-1">
						<p className="truncate text-xs font-medium text-neutral-800">
							{citation.filename}
						</p>
						<p className="mt-0.5 text-xs text-neutral-600">
							Page {citation.page} · {citation.locator}
						</p>
					</div>
					{onJumpToSource && citation.page ? (
						<button
							type="button"
							onClick={() =>
								onJumpToSource({
									filename: citation.filename,
									page: citation.page,
								})
							}
							className={`rounded-full border bg-white p-1.5 transition-colors ${buttonClass}`}
							aria-label={`Jump to ${citation.filename} page ${citation.page}`}
						>
							<ArrowRight className="h-3.5 w-3.5" />
						</button>
					) : null}
				</div>
			))}
		</div>
	);
}

function CitationSummary({
	count,
	citations,
	onJumpToSource,
	tone,
}: CitationBarProps & { tone: "emerald" | "amber" }) {
	const config = CITATION_TONES[tone];
	const Icon = config.icon;

	return (
		<div
			className={`mt-2 overflow-hidden rounded-xl border ${config.borderClass} ${config.backgroundClass}`}
		>
			<div className="flex items-center justify-between gap-3 px-3 py-2.5">
				<div className="min-w-0">
					<p className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${config.captionClass}`}>
						Sources
					</p>
					<div className={`flex items-center gap-2 text-sm font-medium ${config.titleClass}`}>
						<Icon className="h-4 w-4 flex-shrink-0" />
						<span>
							{count} section{count !== 1 ? "s" : ""} {config.description}
						</span>
					</div>
					<p className={`mt-0.5 text-xs ${config.descriptionClass}`}>
						{config.label}
					</p>
				</div>
			</div>
			{citations.length > 0 ? (
				<CitationRows
					citations={citations}
					onJumpToSource={onJumpToSource}
					tint={config.rowTint}
				/>
			) : (
				<div className={`border-t px-3 py-2.5 text-xs ${config.fallbackClass}`}>
					Citations were counted, but this answer does not include parseable file and page details yet.
				</div>
			)}
		</div>
	);
}

export function CitationBar({ count, citations, onJumpToSource }: CitationBarProps) {
	const [dismissed, setDismissed] = useState(false);

	if (count >= 3) {
		return <CitationSummary count={count} citations={citations} onJumpToSource={onJumpToSource} tone="emerald" />;
	}

	if (count >= 1) {
		return <CitationSummary count={count} citations={citations} onJumpToSource={onJumpToSource} tone="amber" />;
	}

	if (dismissed) {
		return null;
	}

	return (
		<div className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
			<AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
			<div className="min-w-0 flex-1">
				<p className="text-xs font-medium text-red-700">
					Not grounded in your documents
				</p>
				<p className="mt-0.5 text-xs leading-relaxed text-red-600">
					This answer couldn&apos;t be traced to any cited file or page. Do not rely on it without independent verification.
				</p>
			</div>
			<button
				type="button"
				onClick={() => setDismissed(true)}
				className="flex-shrink-0 rounded p-0.5 text-red-400 transition-colors hover:bg-red-100 hover:text-red-600"
				aria-label="Dismiss warning"
			>
				<X className="h-3.5 w-3.5" />
			</button>
		</div>
	);
}