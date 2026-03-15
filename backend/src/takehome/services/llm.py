from __future__ import annotations

import re
from collections.abc import AsyncIterator

from pydantic_ai import Agent

from takehome.config import settings  # noqa: F401 — triggers ANTHROPIC_API_KEY export

RESPONSE_FORMAT_REQUIREMENTS = (
    "Response format requirements:\n"
    "1. First write the complete answer body with no source bullets and no 'Sources:' header.\n"
    "2. After the answer body is complete, add a blank line.\n"
    "3. Then add exactly one final section titled 'Sources:'.\n"
    "4. Under that section, put each citation on its own line using '- <filename> | page <number> | <locator>'.\n"
    "5. Stop immediately after the last source line. Do not add any trailing summary, note, or extra sentence after the sources block.\n"
    "6. If the answer is not grounded in the documents, do not include a 'Sources:' block.\n"
)

agent = Agent(
    "anthropic:claude-haiku-4-5-20251001",
    system_prompt=(
        "You are a helpful legal document assistant for commercial real estate lawyers. "
        "You help lawyers review and understand documents during due diligence.\n\n"
        "IMPORTANT INSTRUCTIONS:\n"
        "- Answer questions based on the document content provided.\n"
        "- If your answer is grounded in the documents, write the substantive answer first, then append exactly one 'Sources:' block at the very end.\n"
        "- Never place a 'Sources:' header, source line, filename/page citation, or citation list anywhere before the final section of the response.\n"
        "- Never interleave sources with the prose answer. Do not put source bullets between paragraphs, after individual claims, or in the middle of the answer.\n"
        "- The 'Sources:' block must appear exactly once, must be the final section of the response, and nothing may appear after it.\n"
        "- In that block, put each citation on its own line in this exact format: "
        "'- <filename> | page <number> | <section/clause/paragraph/short locator>'.\n"
        "- Do not mention filenames, page numbers, or source bullets in the answer body unless the user explicitly asks for a quoted citation in the prose.\n"
        "- Always include the exact filename and page number for every citation.\n"
        "- Cite every material factual claim you rely on. Use multiple source lines when needed.\n"
        "- If multiple documents are provided, you can cross-reference information across them.\n"
        "- If the answer is not in any of the documents, say so clearly, say it is not grounded in the documents, "
        "and do not include a Sources block. Do not fabricate information.\n"
        "- Be concise and precise. Lawyers value accuracy over verbosity.\n"
        "- Do not invent citations, filenames, sections, or page numbers."
    ),
)


STRUCTURED_CITATION_PATTERN = re.compile(
    r"^\s*[-*]\s*(?P<filename>.+?\.pdf)\s*\|\s*page\s+(?P<page>\d+)\s*\|\s*(?P<locator>.+?)\s*$",
    re.IGNORECASE | re.MULTILINE,
)


async def generate_title(user_message: str) -> str:
    """Generate a 3-5 word conversation title from the first user message."""
    result = await agent.run(
        f"Generate a concise 3-5 word title for a conversation that starts with: '{user_message}'. "
        "Return only the title, nothing else."
    )
    title = str(result.output).strip().strip('"').strip("'")
    # Truncate if too long
    if len(title) > 100:
        title = title[:97] + "..."
    return title


async def chat_with_document(
    user_message: str,
    document_text: str | None,
    conversation_history: list[dict[str, str]],
    *,
    document_texts: list[tuple[str, str]] | None = None,
) -> AsyncIterator[str]:
    """Stream a response to the user's message, yielding text chunks.

    Builds a prompt that includes document context and conversation history,
    then streams the response from the LLM.

    Args:
        document_texts: List of (filename, extracted_text) tuples for multi-document support.
            If provided, takes precedence over document_text.
    """
    # Build the full prompt with context
    prompt_parts: list[str] = []

    # Add document context if available
    if document_texts:
        prompt_parts.append(
            f"The following are the contents of {len(document_texts)} document(s) being discussed:\n"
        )
        for filename, text in document_texts:
            prompt_parts.append(
                f"<document filename=\"{filename}\">\n"
                f"{text}\n"
                f"</document>\n"
            )
    elif document_text:
        prompt_parts.append(
            "The following is the content of the document being discussed:\n\n"
            "<document>\n"
            f"{document_text}\n"
            "</document>\n"
        )
    else:
        prompt_parts.append(
            "No document has been uploaded yet. If the user asks about a document, "
            "let them know they need to upload one first.\n"
        )

    # Add conversation history
    if conversation_history:
        prompt_parts.append("Previous conversation:\n")
        for msg in conversation_history:
            role = msg["role"]
            content = msg["content"]
            if role == "user":
                prompt_parts.append(f"User: {content}\n")
            elif role == "assistant":
                prompt_parts.append(f"Assistant: {content}\n")
        prompt_parts.append("\n")

    # Add the current user message
    prompt_parts.append(RESPONSE_FORMAT_REQUIREMENTS)
    prompt_parts.append(f"User: {user_message}")

    full_prompt = "\n".join(prompt_parts)

    async with agent.run_stream(full_prompt) as result:
        async for text in result.stream_text(delta=True):
            yield text


def count_sources_cited(response: str) -> int:
    """Count the number of references to document sections, clauses, pages, etc."""
    structured_matches = list(STRUCTURED_CITATION_PATTERN.finditer(response))
    if structured_matches:
        unique_sources = {
            (
                match.group("filename").strip().lower(),
                match.group("page").strip(),
                match.group("locator").strip().lower(),
            )
            for match in structured_matches
        }
        return len(unique_sources)

    patterns = [
        r"section\s+[\w.()-]+",
        r"clause\s+[\w.()-]+",
        r"page\s+\d+",
        r"paragraph\s+[\w.()-]+",
        r"schedule\s+[\w.()-]+",
        r"exhibit\s+[\w.()-]+",
    ]
    matches: set[str] = set()
    for pattern in patterns:
        for match in re.findall(pattern, response, re.IGNORECASE):
            matches.add(match.lower())
    return len(matches)
