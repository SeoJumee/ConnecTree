import logging
from pathlib import Path

from pydub import AudioSegment
from pydub.silence import detect_nonsilent

from .models import VoiceOrigin, VoiceProfile

logger = logging.getLogger(__name__)


def _load_audio(file_path: str) -> AudioSegment:
    return AudioSegment.from_file(file_path)


def _calculate_duration_sec(audio: AudioSegment) -> float:
    return len(audio) / 1000.0


def _calculate_silence_ratio(audio: AudioSegment) -> float:
    total_ms = len(audio)
    if total_ms <= 0:
        return 1.0

    silence_thresh = audio.dBFS - 16 if audio.dBFS != float("-inf") else -50
    nonsilent_ranges = detect_nonsilent(
        audio,
        min_silence_len=300,
        silence_thresh=silence_thresh,
    )

    nonsilent_ms = sum((end - start) for start, end in nonsilent_ranges)
    silence_ms = max(total_ms - nonsilent_ms, 0)
    return silence_ms / total_ms


def _duration_score(duration_sec: float) -> float:
    if duration_sec < 2.5:
        return 0.0
    if duration_sec > 12.0:
        return 0.2

    ideal = 6.0
    distance = abs(duration_sec - ideal)
    return max(0.0, 1.0 - (distance / 6.0))


def _silence_score(silence_ratio: float) -> float:
    if silence_ratio >= 0.7:
        return 0.0
    return max(0.0, 1.0 - silence_ratio)


def _volume_score(audio: AudioSegment) -> float:
    dbfs = audio.dBFS
    if dbfs == float("-inf"):
        return 0.0
    if dbfs <= -35:
        return 0.1
    if dbfs <= -28:
        return 0.4
    if dbfs <= -22:
        return 0.7
    return 1.0


def _compute_quality_score(audio: AudioSegment) -> tuple[float, float, float]:
    duration_sec = _calculate_duration_sec(audio)
    silence_ratio = _calculate_silence_ratio(audio)

    score = (
        _duration_score(duration_sec) * 0.45
        + _silence_score(silence_ratio) * 0.40
        + _volume_score(audio) * 0.15
    )

    return round(duration_sec, 3), round(silence_ratio, 4), round(score * 100, 2)


def analyze_voice_origin(origin: VoiceOrigin) -> VoiceOrigin:
    file_path = Path(origin.file_path)

    if not file_path.exists():
        origin.duration_sec = 0.0
        origin.silence_ratio = 1.0
        origin.quality_score = 0.0
        origin.status = VoiceOrigin.Status.REJECTED
        origin.save(
            update_fields=[
                "duration_sec",
                "silence_ratio",
                "quality_score",
                "status",
                "updated_at",
            ]
        )
        return origin

    try:
        audio = _load_audio(str(file_path))
        duration_sec, silence_ratio, quality_score = _compute_quality_score(audio)

        origin.duration_sec = duration_sec
        origin.silence_ratio = silence_ratio
        origin.quality_score = quality_score
        origin.status = (
            VoiceOrigin.Status.REJECTED
            if quality_score <= 20
            else VoiceOrigin.Status.ANALYZED
        )
        origin.save(
            update_fields=[
                "duration_sec",
                "silence_ratio",
                "quality_score",
                "status",
                "updated_at",
            ]
        )
        return origin
    except Exception as exc:
        logger.warning(
            "음성 분석 실패: origin_id=%s, file_path=%s, error=%s",
            origin.id,
            origin.file_path,
            exc,
        )
        origin.duration_sec = 0.0
        origin.silence_ratio = 1.0
        origin.quality_score = 0.0
        origin.status = VoiceOrigin.Status.REJECTED
        origin.save(
            update_fields=[
                "duration_sec",
                "silence_ratio",
                "quality_score",
                "status",
                "updated_at",
            ]
        )
        return origin


def select_best_reference_origins(
    profile: VoiceProfile,
    top_k: int = 5,
) -> list[VoiceOrigin]:
    origins = list(profile.origins.all())

    if not origins:
        profile.status = VoiceProfile.Status.FAILED
        profile.representative_origin = None
        profile.save(update_fields=["status", "representative_origin", "updated_at"])
        return []

    profile.origins.update(
        is_selected_reference=False,
        reference_rank=None,
    )

    analyzed = []
    for origin in origins:
        analyzed_origin = analyze_voice_origin(origin)
        if analyzed_origin.status != VoiceOrigin.Status.REJECTED:
            analyzed.append(analyzed_origin)

    analyzed.sort(
        key=lambda x: (x.quality_score, -abs((x.duration_sec or 0.0) - 6.0)),
        reverse=True,
    )

    selected = analyzed[:top_k]

    for idx, origin in enumerate(selected, start=1):
        origin.is_selected_reference = True
        origin.reference_rank = idx
        origin.status = VoiceOrigin.Status.SELECTED
        origin.save(
            update_fields=[
                "is_selected_reference",
                "reference_rank",
                "status",
                "updated_at",
            ]
        )

    if selected:
        profile.representative_origin = selected[0]
        profile.status = VoiceProfile.Status.READY
    else:
        profile.representative_origin = None
        profile.status = VoiceProfile.Status.FAILED

    profile.save(update_fields=["representative_origin", "status", "updated_at"])
    return selected