"""Small HTML helpers used by the document layer."""

import re
from html import escape, unescape

_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")


def html_to_text(html: str) -> str:
    """Return a plain-text projection of the given HTML.

    Used to build a searchable, tag-free representation of document content.
    Block-level tags are converted to spaces so words don't run together.
    """
    if not html:
        return ""
    # Turn common block boundaries into spaces before stripping tags.
    spaced = re.sub(r"</(p|div|li|h[1-6]|br)>", " ", html, flags=re.IGNORECASE)
    spaced = re.sub(r"<br\s*/?>", " ", spaced, flags=re.IGNORECASE)
    text = _TAG_RE.sub("", spaced)
    text = unescape(text)
    return _WS_RE.sub(" ", text).strip()


def text_to_html(text: str) -> str:
    """Convert plain text (e.g. a .txt upload) into safe paragraph HTML."""
    if not text.strip():
        return "<p></p>"
    paragraphs = [block for block in text.replace("\r\n", "\n").split("\n\n")]
    html_parts: list[str] = []
    for block in paragraphs:
        lines = [escape(line) for line in block.split("\n")]
        joined = "<br>".join(lines)
        if joined.strip():
            html_parts.append(f"<p>{joined}</p>")
    return "".join(html_parts) or "<p></p>"
