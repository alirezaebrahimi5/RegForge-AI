"""Audit export to Markdown and PDF."""

from __future__ import annotations

from datetime import UTC, datetime
from io import BytesIO

from fpdf import FPDF

from app.models import AuditEvent, Organization, Project


def build_audit_markdown(
    org: Organization,
    events: list[AuditEvent],
    projects: list[Project],
) -> str:
    lines = [
        "# RegForge AI — Audit Export",
        "",
        f"**Organization:** {org.name}",
        f"**Exported:** {datetime.now(UTC).isoformat()}",
        f"**Zero-retention mode:** {'enabled' if org.zero_retention else 'disabled'}",
        "",
        "## Project Inventory",
        "",
    ]
    for project in projects:
        lines.append(
            f"- **{project.project_name}** — {project.risk_level or 'unclassified'} "
            f"(score: {project.risk_score or 'n/a'})"
        )
    lines.extend(["", "## Audit Trail", ""])
    for event in events:
        lines.extend(
            [
                f"### {event.created_at.isoformat()} — {event.action}",
                f"- Entity: {event.entity_type} `{event.entity_id or 'n/a'}`",
                f"- Summary: {event.summary}",
                "",
            ]
        )
    return "\n".join(lines)


def build_audit_pdf(markdown_text: str) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.set_font("Helvetica", size=10)
    for line in markdown_text.splitlines():
        safe = line.encode("latin-1", errors="replace").decode("latin-1")
        pdf.multi_cell(0, 5, safe)
    buf = BytesIO()
    pdf.output(buf)
    return buf.getvalue()
