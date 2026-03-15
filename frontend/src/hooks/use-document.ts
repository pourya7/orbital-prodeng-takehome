import { useCallback, useEffect, useState } from "react";
import * as api from "../lib/api";
import type { Document } from "../types";

export function useDocument(conversationId: string | null) {
	const [documents, setDocuments] = useState<Document[]>([]);
	const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(
		null,
	);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		if (!conversationId) {
			setDocuments([]);
			setSelectedDocumentId(null);
			return;
		}
		try {
			setError(null);
			const detail = await api.fetchConversation(conversationId);
			const docs = detail.documents ?? [];
			setDocuments(docs);
			// Auto-select the first document if none selected or current selection no longer valid
			if (docs.length > 0) {
				setSelectedDocumentId((prev) => {
					if (prev && docs.some((d) => d.id === prev)) return prev;
					return docs[0]?.id ?? null;
				});
			} else {
				setSelectedDocumentId(null);
			}
		} catch (err) {
			setError(
				err instanceof Error ? err.message : "Failed to load documents",
			);
		}
	}, [conversationId]);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const upload = useCallback(
		async (file: File) => {
			if (!conversationId) return null;
			try {
				setUploading(true);
				setError(null);
				const newDocs = await api.uploadDocument(conversationId, file);
				if (newDocs.length > 0) {
					setDocuments((prev) => [...prev, ...newDocs]);
					setSelectedDocumentId(newDocs[newDocs.length - 1]?.id ?? null);
				}
				return newDocs;
			} catch (err) {
				setError(
					err instanceof Error ? err.message : "Failed to upload document",
				);
				return null;
			} finally {
				setUploading(false);
			}
		},
		[conversationId],
	);

	const uploadMultiple = useCallback(
		async (files: File[]) => {
			if (!conversationId) return null;
			try {
				setUploading(true);
				setError(null);
				const newDocs = await api.uploadDocuments(conversationId, files);
				if (newDocs.length > 0) {
					setDocuments((prev) => [...prev, ...newDocs]);
					setSelectedDocumentId(newDocs[newDocs.length - 1]?.id ?? null);
				}
				return newDocs;
			} catch (err) {
				setError(
					err instanceof Error ? err.message : "Failed to upload documents",
				);
				return null;
			} finally {
				setUploading(false);
			}
		},
		[conversationId],
	);

	const selectDocument = useCallback(
		(documentId: string) => {
			if (documents.some((d) => d.id === documentId)) {
				setSelectedDocumentId(documentId);
			}
		},
		[documents],
	);

	const selectedDocument =
		documents.find((d) => d.id === selectedDocumentId) ?? null;

	return {
		documents,
		document: selectedDocument,
		selectedDocumentId,
		selectDocument,
		uploading,
		error,
		upload,
		uploadMultiple,
		refresh,
	};
}
