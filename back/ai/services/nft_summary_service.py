import logging

from contents.models import ValueToken
from ai.services.inference_client import post_json, InferenceClientError

logger = logging.getLogger(__name__)


def _build_group_phrase(group_name: str) -> str:
    group_name = (group_name or "").strip()
    if not group_name:
        return ""

    last_char = group_name[-1]
    has_final_consonant = (ord(last_char) - ord("가")) % 28 != 0 if "가" <= last_char <= "힣" else False

    particle = "과" if has_final_consonant else "와"
    return f"{group_name}{particle} 함께"


def _generate_fallback_summary(value_token: ValueToken) -> str:
    vault = getattr(value_token, "vault", None)

    goal_name = ""
    group_name = ""

    if vault:
        goal_name = (getattr(vault, "vault_name", "") or "").strip()

        connection = getattr(vault, "connection", None)
        if connection:
            group_name = (getattr(connection, "name", "") or "").strip()

    group_phrase = _build_group_phrase(group_name)

    if group_phrase and goal_name:
        summary = f"{group_phrase} {goal_name} 목표를 이루기까지의 시간을 담은 기록이다."
    elif goal_name:
        summary = f"{goal_name} 목표를 이루기까지의 시간을 담은 기록이다."
    else:
        summary = "함께 목표를 이뤄낸 시간을 담은 기록이다."

    return summary[:80]


def generate_value_token_summary(value_token: ValueToken) -> str:
    vault = getattr(value_token, "vault", None)

    vault_name = ""
    group_name = ""
    description = ""

    if vault:
        vault_name = (getattr(vault, "vault_name", "") or "").strip()
        connection = getattr(vault, "connection", None)
        if connection:
            group_name = (getattr(connection, "name", "") or "").strip()

    content = getattr(value_token, "content", None)
    if content:
        description = (getattr(content, "body_md", "") or "").strip()

    payload = {
        "vault_name": vault_name,
        "group_name": group_name,
        "description": description,
    }

    try:
        result = post_json("/generate-nft-summary", payload)
        summary = (result.get("summary") or "").strip()
        if summary:
            return summary
        raise ValueError("summary field is empty in response")
    except (InferenceClientError, ValueError) as e:
        logger.warning("NFT summary AI 호출 실패, fallback 사용: %s", e)
        return _generate_fallback_summary(value_token)


def fill_value_token_ai_summary(
    value_token: ValueToken,
    save: bool = True,
) -> str:
    summary = generate_value_token_summary(value_token)

    value_token.ai_summary = summary

    if save:
        value_token.save(update_fields=["ai_summary"])

    return summary
