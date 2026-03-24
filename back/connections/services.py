from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from .models import Connection, ConnectionMember, ConnectionRole

User = get_user_model()


@transaction.atomic
def create_connection(*, user, name: str, members: list | None = None) -> tuple[Connection, ConnectionMember]:
    """모임 생성. 생성자를 ADMIN으로 자동 등록. members로 초기 멤버 함께 추가 가능."""
    connection = Connection.objects.create(name=name)
    admin_member = ConnectionMember.objects.create(
        connection=connection,
        user=user,
        role=ConnectionRole.ADMIN,
    )
    for m in (members or []):
        if str(m["user_id"]) == str(user.id):
            continue  # 생성자는 이미 ADMIN으로 추가됨
        try:
            target_user = User.objects.get(id=m["user_id"])
        except User.DoesNotExist:
            raise NotFound(f"사용자를 찾을 수 없습니다. (id={m['user_id']})")
        ConnectionMember.objects.create(
            connection=connection,
            user=target_user,
            role=m["role"],
        )
    return connection, admin_member


def update_connection(*, connection: Connection, name: str) -> Connection:
    """모임 이름 수정."""
    connection.name = name
    connection.save(update_fields=["name", "updated_at"])
    return connection


@transaction.atomic
def delete_connection(*, connection: Connection) -> None:
    """모임 삭제. 연결된 지갑이 있으면 불가."""
    if connection.vaults.exists():
        raise ValidationError("연결된 지갑이 있어 삭제할 수 없습니다.")
    connection.delete()


@transaction.atomic
def add_members(*, connection: Connection, members: list) -> list[ConnectionMember]:
    """멤버 일괄 추가. 이미 멤버인 경우 건너뜀, 존재하지 않는 유저면 404."""
    result = []
    for m in members:
        try:
            target_user = User.objects.get(id=m["user_id"])
        except User.DoesNotExist:
            raise NotFound(f"사용자를 찾을 수 없습니다. (id={m['user_id']})")
        if ConnectionMember.objects.filter(connection=connection, user=target_user).exists():
            continue
        result.append(ConnectionMember.objects.create(
            connection=connection,
            user=target_user,
            role=m["role"],
        ))
    return result


def update_member_role(*, connection: Connection, user_id, role: str) -> ConnectionMember:
    """멤버 역할 변경 (ADMIN 전용)."""
    try:
        member = ConnectionMember.objects.get(connection=connection, user_id=user_id)
    except ConnectionMember.DoesNotExist:
        raise NotFound("해당 멤버를 찾을 수 없습니다.")

    member.role = role
    member.save(update_fields=["role"])
    return member


@transaction.atomic
def leave_connection(*, connection: Connection, user) -> None:
    """본인 탈퇴. ADMIN이 유일한 경우 탈퇴 불가. 연결된 Vault 멤버십도 동시 제거."""
    try:
        member = ConnectionMember.objects.get(connection=connection, user=user)
    except ConnectionMember.DoesNotExist:
        raise NotFound("해당 모임의 멤버가 아닙니다.")

    _check_last_admin(connection=connection, member=member)
    _remove_vault_memberships(connection=connection, user=user)
    member.delete()


@transaction.atomic
def remove_member(*, connection: Connection, target_user_id, requesting_user) -> None:
    """멤버 강제 퇴장 (ADMIN 전용). 본인 강퇴 불가."""
    if str(target_user_id) == str(requesting_user.id):
        raise ValidationError("본인은 강퇴할 수 없습니다. 탈퇴를 이용해주세요.")

    try:
        member = ConnectionMember.objects.get(connection=connection, user_id=target_user_id)
    except ConnectionMember.DoesNotExist:
        raise NotFound("해당 멤버를 찾을 수 없습니다.")

    _check_last_admin(connection=connection, member=member)
    _remove_vault_memberships(connection=connection, user=member.user)
    member.delete()


# ── 내부 헬퍼 ────────────────────────────────────────────────────────────────

def _check_last_admin(*, connection: Connection, member: ConnectionMember) -> None:
    """ADMIN이 1명뿐인데 해당 멤버가 ADMIN이면 탈퇴/강퇴 불가."""
    if member.role == ConnectionRole.ADMIN:
        admin_count = ConnectionMember.objects.filter(
            connection=connection, role=ConnectionRole.ADMIN
        ).count()
        if admin_count <= 1:
            raise ValidationError("ADMIN이 최소 1명 필요합니다. 다른 멤버를 ADMIN으로 지정한 후 시도해주세요.")


def _remove_vault_memberships(*, connection: Connection, user) -> None:
    """해당 모임에 연결된 모든 Vault에서 유저의 VaultMember 삭제."""
    from vaults.models import VaultMember
    VaultMember.objects.filter(vault__connection=connection, user=user).delete()
