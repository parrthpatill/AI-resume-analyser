import fitz  # PyMuPDF


def extract_text(file_path: str) -> str:
    """Extract text from a PDF file."""
    doc = fitz.open(file_path)
    text_parts = []
    for page in doc:
        text_parts.append(page.get_text())
    doc.close()
    return "\n".join(text_parts).strip()
