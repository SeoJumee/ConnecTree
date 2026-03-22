import json
import subprocess
import sys
import re
from pathlib import Path

from django.conf import settings


BASE_DIR = Path(__file__).resolve().parents[2]
INFER_SCRIPT_PATH = BASE_DIR / "ai" / "inference" / "infer_opening.py"


def _extract_event_source_text(qa_pairs) -> str:
    if not qa_pairs:
        return ""

    patterns = [
        r"오늘 '(.+?)' 일정은 어땠나요\?",
        r"'(.+?)'에서 가장 기억에 남는 순간이나 대화가 있었나요\?",
        r"오늘 '(.+?)' 일정이 끝난 뒤 어떤 기분이 남았나요\?",
    ]

    for qa in qa_pairs:
        question_text = (qa.get("question_text") or "").strip()
        for pattern in patterns:
            match = re.search(pattern, question_text)
            if match:
                return match.group(1).strip()

    return ""


def generate_fallback_opening(qa_pairs):
    answers = [
        (item.get("answer_text") or "").strip()
        for item in qa_pairs
        if (item.get("answer_text") or "").strip()
    ]

    if answers:
        return "이상하게 오래 마음에 남는 장면이 있어서 오늘을 조금 더 적어보고 싶어졌다."

    return "오늘은 이상하게 마음이 오래 남는 하루였다."

def generate_opening(session, qa_pairs):
    try:
        return generate_opening_with_model(session, qa_pairs)
    except Exception as e:
        print(f"[AI opening fallback] model inference failed: {e}")
        return generate_fallback_opening(qa_pairs)


def generate_opening_with_model(session, qa_pairs):
    base_model = getattr(settings, "AI_OPENING_BASE_MODEL", "")
    adapter_path = getattr(settings, "AI_OPENING_ADAPTER_PATH", "")
    use_bf16 = getattr(settings, "AI_OPENING_USE_BF16", False)
    timeout = getattr(settings, "AI_OPENING_TIMEOUT", 120)

    if not base_model:
        raise ValueError("AI_OPENING_BASE_MODEL is not configured.")
    if not adapter_path:
        raise ValueError("AI_OPENING_ADAPTER_PATH is not configured.")

    questions = [item["question_text"] for item in qa_pairs]
    answers = [item.get("answer_text") or "" for item in qa_pairs]

    source_type = session.source_type

    if source_type == "EVENT":
        source_text = _extract_event_source_text(qa_pairs)
    else:
        source_text = ""

    command = [
        sys.executable,
        str(INFER_SCRIPT_PATH),
        "--base_model", base_model,
        "--adapter_path", adapter_path,
        "--source_type", source_type,
        "--source_text", source_text,
        "--questions", json.dumps(questions, ensure_ascii=False),
        "--answers", json.dumps(answers, ensure_ascii=False),
    ]

    if use_bf16:
        command.append("--use_bf16")

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        check=True,
        timeout=timeout,
    )

    stdout = (result.stdout or "").strip()
    if not stdout:
        raise ValueError("infer_opening.py returned empty stdout.")

    output = json.loads(stdout)
    opening_sentence = (output.get("opening_sentence") or "").strip()

    if not opening_sentence:
        raise ValueError("opening_sentence is missing in inference output.")

    return opening_sentence