from django.shortcuts import get_object_or_404
from django.db.models import QuerySet
from .models import Vault, AssetTransaction, VaultMember, VaultRole
from django.db.models import Case, When, Value, IntegerField, Prefetch

def get_vault_list(*, user) -> QuerySet:
    """사용자가 멤버로 참여 중인 금고 목록 조회"""
    return Vault.objects.filter(members__user=user).select_related('asset__wallet', 'connection').prefetch_related('members__user')

def get_vault_detail(*, vault_id, user) -> Vault:
    """금고 상세 정보 조회 (권한 확인 포함)"""
    sorted_members_qs = get_sorted_member(user=user, members=VaultMember.objects.all())
    vault_base_qs = Vault.objects.prefetch_related(
        Prefetch('members', queryset=sorted_members_qs)
    )
    return get_object_or_404(vault_base_qs, id=vault_id, members__user=user)

def get_transaction_list(*, vault_id, user) -> QuerySet:
    """특정 금고의 트랜잭션 내역 조회"""
    # 사용자가 해당 금고의 멤버인지 먼저 확인
    get_vault_detail(vault_id=vault_id, user=user)
    return AssetTransaction.objects.filter(vaultdetail__vault_id=vault_id).order_by('-created_at')

def get_transaction_detail(*, tx_id, user) -> AssetTransaction:
    """트랜잭션 상세 정보 조회 (권한 확인 포함)"""
    return get_object_or_404(AssetTransaction, id=tx_id, vaultdetail__vault__members__user=user)

def is_vault_admin(*, vault, user) -> bool:
    """사용자가 금고의 관리자인지 확인"""
    return VaultMember.objects.filter(vault=vault, user=user, role='ADMIN').exists()

def get_vault_filter(*, user, reverse=False, connection_id=None) -> QuerySet:
    vaults = get_vault_list(user=user)
    if reverse:
        vaults = vaults.order_by('-asset__created_at')
    else:
        vaults = vaults.order_by('asset__created_at')

    if connection_id:
        vaults = vaults.filter(connection_id=connection_id)

    return vaults

    
def get_sorted_member(*, user, members):
    return members.annotate(
        sort_order=Case(
            When(role=VaultRole.ADMIN, then=Value(1)),
            When(user=user, then=Value(2)),
            default=Value(3),
            output_field=IntegerField(),
        )
    ).order_by('sort_order', '-joined_at')
