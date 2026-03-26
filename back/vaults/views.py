from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from connections.models import Connection
from rest_framework import viewsets
from .models import Vault, AssetAccount, AssetTransaction, VaultStatus
from . import selectors, services, serializers

User = get_user_model()

def success(data=None, message="success", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)

def error(message="error", error_code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": error_code, "message": message}, status=status_code)

class VaultListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """참여 중인 금고 목록 조회"""
        vaults = selectors.get_vault_list(user=request.user)
        serializer = serializers.VaultSerializer(vaults, many=True)
        return success(data=serializer.data, message="금고 목록 조회 성공")

    def post(self, request):
        """금고 생성"""
        serializer = serializers.VaultCreateInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            connection = get_object_or_404(Connection, id=data['connection_id'])
            member_users = User.objects.filter(id__in=data['member_ids'])
            
            vault = services.create_vault_service(
                creator_user=request.user,
                connection=connection,
                vault_name=data['vault_name'],
                member_users=member_users,
                threshold=data['threshold'],
                target_date=data.get('target_date'),
                target_amount=data.get('target_amount')
            )
            return success(
                data=serializers.VaultSerializer(vault).data, 
                message="금고가 성공적으로 생성되었습니다.",
                status_code=status.HTTP_201_CREATED
            )
        except Exception as e:
            return error(message=str(e))


class VaultDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, vault_id):
        """금고 상세 조회"""
        try:
            vault = selectors.get_vault_detail(vault_id=vault_id, user=request.user)
            serializer = serializers.VaultSerializer(vault)
            return success(data=serializer.data, message="금고 상세 조회 성공")
        except Exception as e:
            return error(message=str(e))

    def patch(self, request, vault_id):
        """금고 상태 변경 (동결/폐쇄 등) - 관리자 전용"""
        new_status = request.data.get('status')
        if new_status not in VaultStatus.values:
            return error(message="유효하지 않은 상태입니다.")
        
        try:
            vault = services.update_vault_status_service(vault_id=vault_id, user=request.user, new_status=new_status)
            return success(data=serializers.VaultSerializer(vault).data, message=f"금고 상태가 {new_status}로 변경되었습니다.")
        except Exception as e:
            return error(message=str(e))

class TransactionProposeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, vault_id):
        """송금 제안"""
        serializer = serializers.TransactionProposeInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        account = get_object_or_404(AssetAccount, id=data['account_id'])
        
        try:
            tx = services.propose_transfer_service(
                vault_id=vault_id,
                proposer_user=request.user,
                account=account,
                to_address=data['to_address'],
                amount=data['amount'],
                description=data.get('description', ''),
                signature=data['signature']
            )
            return success(
                data=serializers.AssetTransactionSerializer(tx).data, 
                message="송금 제안이 등록되었습니다.",
                status_code=status.HTTP_201_CREATED
            )
        except Exception as e:
            return error(message=str(e))

class TransactionApproveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, tx_id):
        """트랜잭션 승인(서명 추가)"""
        signature = request.data.get('signature')
        if not signature:
            return error(message="서명이 필요합니다.")
            
        try:
            tx = services.approve_transaction_service(
                transaction_id=tx_id,
                user=request.user,
                signature=signature
            )
            return success(data=serializers.AssetTransactionSerializer(tx).data, message="서명이 성공적으로 등록되었습니다.")
        except Exception as e:
            return error(message=str(e))

class TransactionViewSet(viewsets.GenericViewSet):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = serializers.AssetTransactionSerializer

    def list(self, request, vault_id=None):
        """금고별 트랜잭션 목록 조회 (GET /vaults/{vault_id}/transactions/)"""
        try:
            transactions = selectors.get_transaction_list(vault_id=vault_id, user=request.user)
            serializer = self.get_serializer(transactions, many=True)
            return success(data=serializer.data, message="트랜잭션 목록 조회 성공")
        except Exception as e:
            return error(message=str(e))

    def retrieve(self, request, pk=None, vault_id=None):
        """특정 트랜잭션 상세 조회 (GET /vaults/{vault_id}/transactions/{pk}/)"""
        try:
            # pk가 tx_id 역할을 합니다.
            transaction = selectors.get_transaction_detail(tx_id=pk, user=request.user)
            serializer = self.get_serializer(transaction)
            return success(data=serializer.data, message="트랜잭션 상세 조회 성공")
        except Exception as e:
            return error(message=str(e))