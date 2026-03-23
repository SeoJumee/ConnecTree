from typing import Optional
from contents.models import ValueToken


def generate_value_token_summary(value_token: ValueToken) -> str:
    """
    ValueToken의 Content를 기반으로 NFT 표시용 요약을 생성한다.
    현재는 rule-based fallback.
    이후 LLM 연결 시 이 함수만 교체하면 됨.
    """

    content = getattr(value_token, "content", None)
    if not content:
        return ""

    title = (getattr(content, "title", "") or "").strip()
    body_md = (getattr(content, "body_md", "") or "").strip()

    # 요약 source 텍스트 구성
    if title and body_md:
        source_text = f"{title}\n{body_md}"
    else:
        source_text = body_md or title

    if not source_text:
        return ""

    # 길이 제한 (NFT description 용)
    MAX_LENGTH = 200

    summary = source_text[:MAX_LENGTH].strip()

    if len(source_text) > MAX_LENGTH:
        summary += "..."

    return summary


def fill_value_token_ai_summary(
    value_token: ValueToken,
    save: bool = True,
) -> str:
    """
    ValueToken.ai_summary 필드를 채운다.
    생성 로직에서 이 함수만 호출하면 됨.
    """

    summary = generate_value_token_summary(value_token)

    value_token.ai_summary = summary

    if save:
        value_token.save(update_fields=["ai_summary"])

    return summary