"""Generate a lightweight, valid, zero-dependency sample PDF for the 100-Fix Pack lead magnet."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "lessons.json"
OUT_PDF = ROOT / "downloads" / "mandarin-100-fix-sample.pdf"


def pdf_escape(text: str) -> str:
    # Standard Type1 Helvetica supports WinAnsi / ASCII safely; strip non-ASCII fallback gracefully
    safe = text.encode("latin-1", "ignore").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def wrap_lines(text: str, max_chars: int = 78) -> list[str]:
    words = text.split()
    lines, curr = [], ""
    for w in words:
        cand = f"{curr} {w}".strip()
        if len(cand) > max_chars and curr:
            lines.append(curr)
            curr = w
        else:
            curr = cand
    if curr:
        lines.append(curr)
    return lines


def build_pdf(lines_spec: list[tuple[str, int, str]]) -> bytes:
    # lines_spec: list of (font, size, text)
    ops = ["BT", "50 760 Td"]
    y = 760
    for font, size, text in lines_spec:
        if y < 60:
            break
        ops.append(f"/{font} {size} Tf")
        ops.append(f"({pdf_escape(text)}) Tj")
        step = int(size * 1.45)
        ops.append(f"0 -{step} Td")
        y -= step
    ops.append("ET")
    stream = "\n".join(ops).encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
        (
            f"6 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("ascii")
            + stream
            + b"\nendstream\nendobj\n"
        ),
    ]

    header = b"%PDF-1.4\n"
    body = bytearray(header)
    offsets = [0]
    for obj in objects:
        offsets.append(len(body))
        body.extend(obj)

    xref_pos = len(body)
    body.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    body.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        body.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    body.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(body)


def main() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    site = data["site"]
    lines: list[tuple[str, int, str]] = [
        ("F2", 18, "Mandarin Made Simple - 100 Real-Life Fixes (Free Sample)"),
        ("F1", 10, f"Practice with native 1.0x / 0.7x audio & quizzes at https://{site['domain']}"),
        ("F1", 8, ""),
    ]
    for idx, lesson in enumerate(data["lessons"], start=1):
        ascii_title = f"Fix #{idx}: {lesson['id'].replace('-', ' ').title()} ({lesson['categoryLabel']})"
        lines.append(("F2", 12, ascii_title))
        for rl in wrap_lines("1-Second Rule: " + lesson["rule"].encode("ascii", "ignore").decode("ascii")):
            lines.append(("F1", 10, rl))
        for side in lesson["sides"]:
            ex = side["examples"][0]
            lines.append(("F1", 9, f"  - {side['pinyin']}: {ex['py']}  =>  {ex['en']}"))
        lines.append(("F1", 6, ""))

    lines.append(("F2", 10, f"Full 100-Fix Pack + Anki Audio Deck coming soon at {site['domain']}"))

    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    OUT_PDF.write_bytes(build_pdf(lines))
    print(f"Wrote sample PDF to {OUT_PDF} ({OUT_PDF.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
