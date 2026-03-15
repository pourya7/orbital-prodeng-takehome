import {
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	FileText,
	Loader2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Document as PDFDocument, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { getDocumentUrl } from "../lib/api";
import type { Document } from "../types";
import { Button } from "./ui/button";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
	"pdfjs-dist/build/pdf.worker.min.mjs",
	import.meta.url,
).toString();

const MIN_WIDTH = 280;
const MAX_WIDTH = 700;
const DEFAULT_WIDTH = 400;

interface DocumentViewerProps {
	documents: Document[];
	selectedDocument: Document | null;
	onSelectDocument: (documentId: string) => void;
	jumpTarget?: { page?: number; key: number } | null;
}

export function DocumentViewer({
	documents,
	selectedDocument,
	onSelectDocument,
	jumpTarget,
}: DocumentViewerProps) {
	const [numPages, setNumPages] = useState<number>(0);
	const [currentPage, setCurrentPage] = useState(1);
	const [pdfLoading, setPdfLoading] = useState(true);
	const [pdfError, setPdfError] = useState<string | null>(null);
	const [width, setWidth] = useState(DEFAULT_WIDTH);
	const [dragging, setDragging] = useState(false);
	const [dropdownOpen, setDropdownOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const dropdownRef = useRef<HTMLDivElement>(null);
	const scrollAreaRef = useRef<HTMLDivElement>(null);

	// Jump to page when jumpTarget changes
	useEffect(() => {
		if (jumpTarget?.page && jumpTarget.page >= 1 && jumpTarget.page <= numPages) {
			setCurrentPage(jumpTarget.page);
			scrollAreaRef.current?.scrollTo({ top: 0, behavior: "smooth" });
		}
	}, [jumpTarget, numPages]);

	// Reset page when document changes
	const selectedId = selectedDocument?.id;
	useEffect(() => {
		setCurrentPage(1);
		setPdfLoading(true);
		setPdfError(null);
		setNumPages(0);
	}, [selectedId]);

	// Close dropdown on outside click
	useEffect(() => {
		if (!dropdownOpen) return;
		const handleClick = (e: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(e.target as Node)
			) {
				setDropdownOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClick);
		return () => document.removeEventListener("mousedown", handleClick);
	}, [dropdownOpen]);

	const handleMouseDown = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			setDragging(true);

			const startX = e.clientX;
			const startWidth = width;

			const handleMouseMove = (moveEvent: MouseEvent) => {
				const delta = startX - moveEvent.clientX;
				const newWidth = Math.min(
					MAX_WIDTH,
					Math.max(MIN_WIDTH, startWidth + delta),
				);
				setWidth(newWidth);
			};

			const handleMouseUp = () => {
				setDragging(false);
				window.removeEventListener("mousemove", handleMouseMove);
				window.removeEventListener("mouseup", handleMouseUp);
			};

			window.addEventListener("mousemove", handleMouseMove);
			window.addEventListener("mouseup", handleMouseUp);
		},
		[width],
	);

	const pdfPageWidth = width - 48;

	if (documents.length === 0) {
		return (
			<div
				style={{ width }}
				className="flex h-full flex-shrink-0 flex-col items-center justify-center border-l border-neutral-200 bg-neutral-50"
			>
				<FileText className="mb-3 h-10 w-10 text-neutral-300" />
				<p className="text-sm text-neutral-400">No documents uploaded</p>
			</div>
		);
	}

	if (!selectedDocument) {
		return (
			<div
				style={{ width }}
				className="flex h-full flex-shrink-0 flex-col items-center justify-center border-l border-neutral-200 bg-neutral-50"
			>
				<FileText className="mb-3 h-10 w-10 text-neutral-300" />
				<p className="text-sm text-neutral-400">Select a document to view</p>
			</div>
		);
	}

	const pdfUrl = getDocumentUrl(selectedDocument.id);

	return (
		<div
			ref={containerRef}
			style={{ width }}
			className="relative flex h-full flex-shrink-0 flex-col border-l border-neutral-200 bg-white"
		>
			{/* Resize handle */}
			<div
				className={`absolute top-0 left-0 z-10 h-full w-1.5 cursor-col-resize transition-colors hover:bg-neutral-300 ${
					dragging ? "bg-neutral-400" : ""
				}`}
				onMouseDown={handleMouseDown}
			/>

			{/* Header with document selector */}
			<div className="border-b border-neutral-100 px-4 py-3">
				<div ref={dropdownRef} className="relative">
					<button
						type="button"
						onClick={() => setDropdownOpen(!dropdownOpen)}
						className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-neutral-50"
					>
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-medium text-neutral-800">
								{selectedDocument.filename}
							</p>
							<p className="text-xs text-neutral-400">
								{selectedDocument.page_count} page
								{selectedDocument.page_count !== 1 ? "s" : ""}
								{documents.length > 1 && (
									<span className="ml-1.5">
										&middot; {documents.length} documents
									</span>
								)}
							</p>
						</div>
						{documents.length > 1 && (
							<ChevronDown
								className={`ml-2 h-4 w-4 flex-shrink-0 text-neutral-400 transition-transform ${
									dropdownOpen ? "rotate-180" : ""
								}`}
							/>
						)}
					</button>

					{/* Dropdown menu */}
					{dropdownOpen && documents.length > 1 && (
						<div className="absolute right-0 left-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
							{documents.map((doc) => (
								<button
									key={doc.id}
									type="button"
									onClick={() => {
										onSelectDocument(doc.id);
										setDropdownOpen(false);
									}}
									className={`flex w-full items-center gap-2 px-3 py-2 text-left transition-colors ${
										doc.id === selectedDocument.id
											? "bg-neutral-100"
											: "hover:bg-neutral-50"
									}`}
								>
									<FileText className="h-3.5 w-3.5 flex-shrink-0 text-neutral-400" />
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm text-neutral-800">
											{doc.filename}
										</p>
										<p className="text-xs text-neutral-400">
											{doc.page_count} page
											{doc.page_count !== 1 ? "s" : ""}
										</p>
									</div>
									{doc.id === selectedDocument.id && (
										<span className="text-xs font-medium text-neutral-500">
											Viewing
										</span>
									)}
								</button>
							))}
						</div>
					)}
				</div>
			</div>

			{/* PDF content */}
			<div ref={scrollAreaRef} className="flex-1 overflow-y-auto p-4">
				{pdfError && (
					<div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
						{pdfError}
					</div>
				)}

				<PDFDocument
					key={selectedDocument.id}
					file={pdfUrl}
					onLoadSuccess={({ numPages: pages }) => {
						setNumPages(pages);
						setPdfLoading(false);
						setPdfError(null);
					}}
					onLoadError={(error) => {
						setPdfError(`Failed to load PDF: ${error.message}`);
						setPdfLoading(false);
					}}
					loading={
						<div className="flex items-center justify-center py-12">
							<Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
						</div>
					}
				>
					{!pdfLoading && !pdfError && (
						<Page
							pageNumber={currentPage}
							width={pdfPageWidth}
							loading={
								<div className="flex items-center justify-center py-12">
									<Loader2 className="h-5 w-5 animate-spin text-neutral-300" />
								</div>
							}
						/>
					)}
				</PDFDocument>
			</div>

			{/* Page navigation */}
			{numPages > 0 && (
				<div className="flex items-center justify-center gap-3 border-t border-neutral-100 px-4 py-2.5">
					<Button
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={currentPage <= 1}
						onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
					>
						<ChevronLeft className="h-4 w-4" />
					</Button>
					<span className="text-xs text-neutral-500">
						Page {currentPage} of {numPages}
					</span>
					<Button
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={currentPage >= numPages}
						onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
					>
						<ChevronRight className="h-4 w-4" />
					</Button>
				</div>
			)}
		</div>
	);
}
