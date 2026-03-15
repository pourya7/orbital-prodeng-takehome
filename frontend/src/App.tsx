import { useCallback, useState } from "react";
import type { SourceJumpTarget } from "./lib/citations";
import { ChatSidebar } from "./components/ChatSidebar";
import { ChatWindow } from "./components/ChatWindow";
import { DocumentViewer } from "./components/DocumentViewer";
import { TooltipProvider } from "./components/ui/tooltip";
import { useConversations } from "./hooks/use-conversations";
import { useDocument } from "./hooks/use-document";
import { useMessages } from "./hooks/use-messages";

function normalizeFilename(filename: string): string {
	return filename.replace(/['"`]/g, "").trim().toLowerCase();
}

export default function App() {
	const {
		conversations,
		selectedId,
		loading: conversationsLoading,
		create,
		select,
		remove,
		refresh: refreshConversations,
	} = useConversations();

	const {
		messages,
		loading: messagesLoading,
		error: messagesError,
		streaming,
		streamingContent,
		send,
	} = useMessages(selectedId);

	const {
		documents,
		document,
		selectDocument,
		upload,
		uploadMultiple,
		refresh: refreshDocuments,
	} = useDocument(selectedId);

	const [jumpTarget, setJumpTarget] = useState<{
		page?: number;
		key: number;
	} | null>(null);

	const handleJumpToSource = useCallback(
		(target: SourceJumpTarget) => {
			if (target.filename && documents.length > 0) {
				const normalizedTarget = normalizeFilename(target.filename);
				const match = documents.find((documentItem) => {
					const normalizedDocument = normalizeFilename(documentItem.filename);
					return (
						normalizedDocument === normalizedTarget ||
						normalizedDocument.includes(normalizedTarget) ||
						normalizedTarget.includes(normalizedDocument)
					);
				});
				if (match) {
					selectDocument(match.id);
				}
			}

			setJumpTarget({ page: target.page, key: Date.now() });
		},
		[documents, selectDocument],
	);

	const handleSend = useCallback(
		async (content: string) => {
			await send(content);
			refreshConversations();
		},
		[send, refreshConversations],
	);

	const handleUpload = useCallback(
		async (file: File) => {
			const docs = await upload(file);
			if (docs) {
				refreshDocuments();
				refreshConversations();
			}
		},
		[upload, refreshDocuments, refreshConversations],
	);

	const handleUploadMultiple = useCallback(
		async (files: File[]) => {
			const docs = await uploadMultiple(files);
			if (docs) {
				refreshDocuments();
				refreshConversations();
			}
		},
		[uploadMultiple, refreshDocuments, refreshConversations],
	);

	const handleCreate = useCallback(async () => {
		await create();
	}, [create]);

	return (
		<TooltipProvider delayDuration={200}>
			<div className="flex h-screen bg-neutral-50">
				<ChatSidebar
					conversations={conversations}
					selectedId={selectedId}
					loading={conversationsLoading}
					onSelect={select}
					onCreate={handleCreate}
					onDelete={remove}
				/>

				<ChatWindow
					messages={messages}
					loading={messagesLoading}
					error={messagesError}
					streaming={streaming}
					streamingContent={streamingContent}
					documents={documents}
					conversationId={selectedId}
					onSend={handleSend}
					onUpload={handleUpload}
					onUploadMultiple={handleUploadMultiple}
					onJumpToSource={handleJumpToSource}
				/>

				<DocumentViewer
					documents={documents}
					selectedDocument={document}
					onSelectDocument={selectDocument}
					jumpTarget={jumpTarget}
				/>
			</div>
		</TooltipProvider>
	);
}
