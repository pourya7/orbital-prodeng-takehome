import { Loader2, Upload } from "lucide-react";
import { type DragEvent, useCallback, useRef, useState } from "react";

interface DocumentUploadProps {
	onUpload: (file: File) => void;
	onUploadMultiple?: (files: File[]) => void;
	uploading?: boolean;
}

export function DocumentUpload({
	onUpload,
	onUploadMultiple,
	uploading = false,
}: DocumentUploadProps) {
	const [dragOver, setDragOver] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handleDragOver = useCallback((e: DragEvent) => {
		e.preventDefault();
		setDragOver(true);
	}, []);

	const handleDragLeave = useCallback((e: DragEvent) => {
		e.preventDefault();
		setDragOver(false);
	}, []);

	const handleDrop = useCallback(
		(e: DragEvent) => {
			e.preventDefault();
			setDragOver(false);
			const droppedFiles = Array.from(e.dataTransfer.files).filter(
				(f) => f.type === "application/pdf",
			);
			if (droppedFiles.length === 0) return;
			if (droppedFiles.length === 1 && droppedFiles[0]) {
				onUpload(droppedFiles[0]);
			} else if (onUploadMultiple) {
				onUploadMultiple(droppedFiles);
			} else {
				for (const file of droppedFiles) {
					onUpload(file);
				}
			}
		},
		[onUpload, onUploadMultiple],
	);

	const handleClick = useCallback(() => {
		fileInputRef.current?.click();
	}, []);

	const handleFileChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const files = e.target.files;
			if (!files || files.length === 0) return;
			const fileArray = Array.from(files);
			if (fileArray.length === 1 && fileArray[0]) {
				onUpload(fileArray[0]);
			} else if (onUploadMultiple) {
				onUploadMultiple(fileArray);
			} else {
				for (const file of fileArray) {
					onUpload(file);
				}
			}
			if (fileInputRef.current) {
				fileInputRef.current.value = "";
			}
		},
		[onUpload, onUploadMultiple],
	);

	return (
		<button
			type="button"
			className={`w-full max-w-md cursor-pointer rounded-xl border-2 border-dashed px-8 py-10 text-center transition-colors ${
				dragOver
					? "border-neutral-400 bg-neutral-100"
					: "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50"
			}`}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			onClick={handleClick}
		>
			<input
				ref={fileInputRef}
				type="file"
				accept=".pdf"
				multiple
				className="hidden"
				onChange={handleFileChange}
			/>

			{uploading ? (
				<div className="flex flex-col items-center">
					<Loader2 className="mb-3 h-10 w-10 animate-spin text-neutral-400" />
					<p className="text-sm font-medium text-neutral-600">
						Uploading document...
					</p>
				</div>
			) : (
				<div className="flex flex-col items-center">
					<Upload className="mb-3 h-10 w-10 text-neutral-400" />
					<p className="text-sm font-medium text-neutral-600">
						Upload PDF documents
					</p>
					<p className="mt-1 text-xs text-neutral-400">
						Click or drag and drop &middot; Multiple files supported
					</p>
				</div>
			)}
		</button>
	);
}
