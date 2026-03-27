def serialize_monthly_report(report):
    highlight = report.highlight_content

    preview_text = ""
    if highlight:
        preview_text = (getattr(highlight, "body_md", "") or "")[:120]

    return {
        "year_month": report.year_month,
        "total_records": report.total_records,
        "dominant_emotion": report.dominant_emotion,
        "dominant_topic": report.dominant_topic,
        "key_person": report.key_person,
        "highlight_content": None if not highlight else {
            "id": highlight.id,
            "preview": preview_text,
            "created_at": highlight.created_at,
        }
    }