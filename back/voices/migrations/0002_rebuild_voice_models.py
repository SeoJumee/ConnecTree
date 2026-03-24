from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ('voices', '0001_initial'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # 기존 데이터 정리 (dev 환경)
        migrations.RunSQL("TRUNCATE TABLE voice_permissions, voice_assets, voice_models, voice_origins RESTART IDENTITY CASCADE;"),

        # VoiceModel 완전 재구성
        migrations.DeleteModel(name='VoiceModel'),
        migrations.DeleteModel(name='VoiceAsset'),
        migrations.DeleteModel(name='VoicePermission'),
        migrations.DeleteModel(name='VoiceOrigin'),

        # VoiceOrigin 재생성
        migrations.CreateModel(
            name='VoiceOrigin',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('file_path', models.CharField(max_length=500)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='voice_origins', to=settings.AUTH_USER_MODEL)),
            ],
            options={'db_table': 'voice_origins'},
        ),

        # VoiceModel 재생성 (owner OneToOne, status, elevenlabs_voice_id)
        migrations.CreateModel(
            name='VoiceModel',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('elevenlabs_voice_id', models.CharField(blank=True, max_length=255, null=True)),
                ('status', models.CharField(
                    choices=[('PROCESSING', '학습 중'), ('READY', '사용 가능'), ('FAILED', '학습 실패')],
                    default='PROCESSING',
                    max_length=20,
                )),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('owner', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='voice_model', to=settings.AUTH_USER_MODEL)),
            ],
            options={'db_table': 'voice_models'},
        ),

        # VoiceAsset 재생성
        migrations.CreateModel(
            name='VoiceAsset',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('text_input', models.TextField()),
                ('file_path', models.CharField(max_length=500)),
                ('duration_ms', models.PositiveIntegerField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='voice_assets', to=settings.AUTH_USER_MODEL)),
                ('voice_model', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='voice_assets', to='voices.voicemodel')),
                ('content', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='voice_asset', to='contents.content')),
            ],
            options={'db_table': 'voice_assets'},
        ),

        # VoicePermission 재생성
        migrations.CreateModel(
            name='VoicePermission',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='voice_permissions', to=settings.AUTH_USER_MODEL)),
                ('voice_model', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='permissions', to='voices.voicemodel')),
            ],
            options={
                'db_table': 'voice_permissions',
                'unique_together': {('voice_model', 'user')},
            },
        ),
    ]
