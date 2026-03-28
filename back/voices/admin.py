from django.contrib import admin

from .models import VoiceProfile, VoiceOrigin, VoiceAsset, VoicePermission


@admin.register(VoiceProfile)
class VoiceProfileAdmin(admin.ModelAdmin):
    list_display = ("id", "owner", "status", "representative_origin", "created_at")
    list_filter = ("status",)
    search_fields = ("owner__nickname",)


@admin.register(VoiceOrigin)
class VoiceOriginAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "profile",
        "quality_score",
        "duration_sec",
        "silence_ratio",
        "is_selected_reference",
        "reference_rank",
        "status",
    )
    list_filter = ("status", "is_selected_reference")
    ordering = ("-quality_score",)


@admin.register(VoiceAsset)
class VoiceAssetAdmin(admin.ModelAdmin):
    list_display = ("id", "owner", "voice_profile", "duration_ms", "created_at")
    search_fields = ("owner__nickname",)


@admin.register(VoicePermission)
class VoicePermissionAdmin(admin.ModelAdmin):
    list_display = ("voice_profile", "user")