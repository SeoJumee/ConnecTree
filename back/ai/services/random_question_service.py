import random
from ai.models import RandomQuestion


GROUP_1 = ["DAILY", "SCENE"]
GROUP_2 = ["EMOTION", "REFLECTION"]
GROUP_3 = ["RELATION", "SMALL_TALK"]


def _pick_one(categories, exclude_ids=None):
    exclude_ids = exclude_ids or []

    queryset = RandomQuestion.objects.filter(
        is_active=True,
        category__in=categories,
    ).exclude(id__in=exclude_ids)

    questions = list(queryset)
    if not questions:
        return None

    weighted_pool = []
    for question in questions:
        weight = max(question.priority, 1)
        weighted_pool.extend([question] * weight)

    return random.choice(weighted_pool)


def select_random_questions():
    selected = []

    q1 = _pick_one(GROUP_1)
    if q1:
        selected.append(q1)

    q2 = _pick_one(GROUP_2, exclude_ids=[q.id for q in selected])
    if q2:
        selected.append(q2)

    q3 = _pick_one(GROUP_3, exclude_ids=[q.id for q in selected])
    if q3:
        selected.append(q3)

    if len(selected) < 3:
        remain_ids = [q.id for q in selected]
        fallback_queryset = RandomQuestion.objects.filter(is_active=True).exclude(id__in=remain_ids)
        fallback_questions = list(fallback_queryset)

        while len(selected) < 3 and fallback_questions:
            picked = random.choice(fallback_questions)
            selected.append(picked)
            fallback_questions = [q for q in fallback_questions if q.id != picked.id]

    return selected