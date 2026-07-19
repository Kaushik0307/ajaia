"""Minimal, dependency-free Markdown to HTML converter.

This intentionally supports only the subset of Markdown the editor produces
(headings, bold, italic, lists, paragraphs). Keeping it dependency-free avoids
adding a heavyweight library for a small upload feature.
"""

import re
from html import escape


def _inline(text: str) -> str:
    """Apply inline formatting (bold, italic, code) to already-escaped text."""
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"__(.+?)__", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", r"<em>\1</em>", text)
    text = re.sub(r"(?<!_)_(?!_)(.+?)(?<!_)_(?!_)", r"<em>\1</em>", text)
    text = re.sub(r"`(.+?)`", r"<code>\1</code>", text)
    return text


def markdown_to_html(markdown: str) -> str:
    """Convert a Markdown string into TipTap-compatible HTML."""
    lines = markdown.replace("\r\n", "\n").split("\n")
    html_parts: list[str] = []
    list_type: str | None = None
    paragraph: list[str] = []

    def flush_paragraph() -> None:
        if paragraph:
            html_parts.append(f"<p>{_inline(' '.join(paragraph))}</p>")
            paragraph.clear()

    def close_list() -> None:
        nonlocal list_type
        if list_type:
            html_parts.append(f"</{list_type}>")
            list_type = None

    for raw_line in lines:
        line = raw_line.rstrip()
        escaped = escape(line.strip())

        heading = re.match(r"^(#{1,6})\s+(.*)$", line.strip())
        ordered = re.match(r"^\d+\.\s+(.*)$", line.strip())
        unordered = re.match(r"^[-*+]\s+(.*)$", line.strip())

        if heading:
            flush_paragraph()
            close_list()
            level = len(heading.group(1))
            html_parts.append(f"<h{level}>{_inline(escape(heading.group(2)))}</h{level}>")
        elif ordered:
            flush_paragraph()
            if list_type != "ol":
                close_list()
                list_type = "ol"
                html_parts.append("<ol>")
            html_parts.append(f"<li>{_inline(escape(ordered.group(1)))}</li>")
        elif unordered:
            flush_paragraph()
            if list_type != "ul":
                close_list()
                list_type = "ul"
                html_parts.append("<ul>")
            html_parts.append(f"<li>{_inline(escape(unordered.group(1)))}</li>")
        elif not line.strip():
            flush_paragraph()
            close_list()
        else:
            close_list()
            paragraph.append(escaped)

    flush_paragraph()
    close_list()
    return "".join(html_parts) or "<p></p>"
