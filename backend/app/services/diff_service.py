import difflib
import re


def _split_paragraphs(text: str) -> list[str]:
    """Split text into paragraphs on double-newline boundaries."""
    paragraphs = re.split(r"\n\s*\n", text.strip())
    return [p.strip() for p in paragraphs if p.strip()]


def _detect_section(text: str) -> str | None:
    """Detect if a paragraph looks like a section header."""
    first_line = text.split("\n")[0].strip()
    if not first_line:
        return None
    # ALL CAPS lines (at least 3 chars, mostly letters)
    if len(first_line) >= 3 and first_line == first_line.upper() and re.search(r"[A-Z]", first_line):
        return first_line
    # Lines ending with colon
    if first_line.endswith(":") and len(first_line) < 60:
        return first_line.rstrip(":")
    return None


def _word_diff(old_text: str, new_text: str) -> list[dict]:
    """Compute word-level diff for a changed paragraph."""
    old_words = old_text.split()
    new_words = new_text.split()
    sm = difflib.SequenceMatcher(None, old_words, new_words)
    result = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            result.append({"type": "equal", "text": " ".join(old_words[i1:i2])})
        elif op == "delete":
            result.append({"type": "remove", "text": " ".join(old_words[i1:i2])})
        elif op == "insert":
            result.append({"type": "add", "text": " ".join(new_words[j1:j2])})
        elif op == "replace":
            result.append({"type": "remove", "text": " ".join(old_words[i1:i2])})
            result.append({"type": "add", "text": " ".join(new_words[j1:j2])})
    return result


def compute_diff(old_text: str, new_text: str) -> dict:
    """Compare two resume texts and return structured paragraph-level diff.

    Returns:
        {
            "changes": [
                {"type": "unchanged|added|removed|changed",
                 "old_text": "...", "new_text": "...",
                 "section_hint": "...", "word_changes": [...]},
                ...
            ],
            "stats": {"added": N, "removed": N, "changed": N, "unchanged": N}
        }
    """
    old_paras = _split_paragraphs(old_text or "")
    new_paras = _split_paragraphs(new_text or "")

    sm = difflib.SequenceMatcher(None, old_paras, new_paras)
    changes = []
    stats = {"added": 0, "removed": 0, "changed": 0, "unchanged": 0}
    current_section = None

    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal":
            for p in old_paras[i1:i2]:
                section = _detect_section(p)
                if section:
                    current_section = section
                changes.append({
                    "type": "unchanged",
                    "old_text": p,
                    "new_text": p,
                    "section_hint": current_section,
                    "word_changes": None,
                })
                stats["unchanged"] += 1

        elif op == "delete":
            for p in old_paras[i1:i2]:
                section = _detect_section(p)
                if section:
                    current_section = section
                changes.append({
                    "type": "removed",
                    "old_text": p,
                    "new_text": None,
                    "section_hint": current_section,
                    "word_changes": None,
                })
                stats["removed"] += 1

        elif op == "insert":
            for p in new_paras[j1:j2]:
                section = _detect_section(p)
                if section:
                    current_section = section
                changes.append({
                    "type": "added",
                    "old_text": None,
                    "new_text": p,
                    "section_hint": current_section,
                    "word_changes": None,
                })
                stats["added"] += 1

        elif op == "replace":
            old_chunk = old_paras[i1:i2]
            new_chunk = new_paras[j1:j2]
            # Match up paragraphs pairwise where possible
            for k in range(max(len(old_chunk), len(new_chunk))):
                old_p = old_chunk[k] if k < len(old_chunk) else None
                new_p = new_chunk[k] if k < len(new_chunk) else None

                if old_p:
                    section = _detect_section(old_p)
                    if section:
                        current_section = section
                if new_p:
                    section = _detect_section(new_p)
                    if section:
                        current_section = section

                if old_p and new_p:
                    changes.append({
                        "type": "changed",
                        "old_text": old_p,
                        "new_text": new_p,
                        "section_hint": current_section,
                        "word_changes": _word_diff(old_p, new_p),
                    })
                    stats["changed"] += 1
                elif old_p:
                    changes.append({
                        "type": "removed",
                        "old_text": old_p,
                        "new_text": None,
                        "section_hint": current_section,
                        "word_changes": None,
                    })
                    stats["removed"] += 1
                else:
                    changes.append({
                        "type": "added",
                        "old_text": None,
                        "new_text": new_p,
                        "section_hint": current_section,
                        "word_changes": None,
                    })
                    stats["added"] += 1

    return {"changes": changes, "stats": stats}
