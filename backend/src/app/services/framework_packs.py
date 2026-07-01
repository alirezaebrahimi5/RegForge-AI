"""Multi-framework compliance pack definitions."""

from __future__ import annotations

FRAMEWORK_PACKS: dict[str, dict] = {
    "eu_ai_act": {
        "id": "eu_ai_act",
        "name": "EU AI Act",
        "description": "Annex III high-risk requirements and Article 9–15 controls.",
        "checklist": [
            {
                "id": "art-9",
                "article": "Article 9",
                "title": "Risk management system documented and maintained",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-10",
                "article": "Article 10",
                "title": "Data governance practices for training and inference data",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-11",
                "article": "Article 11",
                "title": "Annex IV technical documentation complete",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-12",
                "article": "Article 12",
                "title": "Automatic event logging enabled",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-13",
                "article": "Article 13",
                "title": "Transparency information provided to deployers/users",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-14",
                "article": "Article 14",
                "title": "Human oversight measures implemented",
                "framework": "eu_ai_act",
            },
            {
                "id": "art-15",
                "article": "Article 15",
                "title": "Accuracy, robustness, and cybersecurity validated",
                "framework": "eu_ai_act",
            },
        ],
    },
    "iso_42001": {
        "id": "iso_42001",
        "name": "ISO/IEC 42001",
        "description": "AI management system — policy, roles, and continual improvement.",
        "checklist": [
            {
                "id": "iso-context",
                "article": "Clause 4",
                "title": "Organizational context and interested parties documented",
                "framework": "iso_42001",
            },
            {
                "id": "iso-leadership",
                "article": "Clause 5",
                "title": "AI policy and roles assigned at leadership level",
                "framework": "iso_42001",
            },
            {
                "id": "iso-planning",
                "article": "Clause 6",
                "title": "AI risks and opportunities addressed in planning",
                "framework": "iso_42001",
            },
            {
                "id": "iso-support",
                "article": "Clause 7",
                "title": "Resources, competence, and awareness for AI operations",
                "framework": "iso_42001",
            },
            {
                "id": "iso-operation",
                "article": "Clause 8",
                "title": "Operational planning and control for AI lifecycle",
                "framework": "iso_42001",
            },
            {
                "id": "iso-evaluation",
                "article": "Clause 9",
                "title": "Performance evaluation and internal audit program",
                "framework": "iso_42001",
            },
            {
                "id": "iso-improvement",
                "article": "Clause 10",
                "title": "Continual improvement and corrective action process",
                "framework": "iso_42001",
            },
        ],
    },
    "nist_ai_rmf": {
        "id": "nist_ai_rmf",
        "name": "NIST AI RMF",
        "description": "Govern, Map, Measure, and Manage functions for trustworthy AI.",
        "checklist": [
            {
                "id": "nist-govern",
                "article": "GOVERN",
                "title": "Policies, accountability, and workforce diversity established",
                "framework": "nist_ai_rmf",
            },
            {
                "id": "nist-map",
                "article": "MAP",
                "title": "Context, categorization, and impacts mapped for the AI system",
                "framework": "nist_ai_rmf",
            },
            {
                "id": "nist-measure",
                "article": "MEASURE",
                "title": "Metrics, TEVV, and bias/fairness measurement in place",
                "framework": "nist_ai_rmf",
            },
            {
                "id": "nist-manage",
                "article": "MANAGE",
                "title": "Prioritized risks managed with response and recovery plans",
                "framework": "nist_ai_rmf",
            },
        ],
    },
}


def list_framework_packs() -> list[dict]:
    return [
        {
            "id": pack["id"],
            "name": pack["name"],
            "description": pack["description"],
            "itemCount": len(pack["checklist"]),
        }
        for pack in FRAMEWORK_PACKS.values()
    ]


def build_merged_checklist(active_frameworks: list[str]) -> list[dict]:
    items: list[dict] = []
    seen: set[str] = set()
    for framework_id in active_frameworks:
        pack = FRAMEWORK_PACKS.get(framework_id)
        if not pack:
            continue
        for item in pack["checklist"]:
            if item["id"] in seen:
                continue
            seen.add(item["id"])
            items.append(
                {
                    **item,
                    "completed": False,
                    "notes": "",
                }
            )
    items.append(
        {
            "id": "conformity",
            "article": "Annex VI",
            "title": "Conformity assessment procedure initiated",
            "framework": "eu_ai_act",
            "completed": False,
            "notes": "",
        }
    )
    return items


def filter_frameworks_for_plan(active: list[str], allowed: list[str]) -> list[str]:
    return [f for f in active if f in allowed]
