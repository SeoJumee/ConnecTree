from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework import viewsets
from integrations.blockchain.asset_accounts import sync_asset_account_balance, sync_asset_accounts
from .models import Vault, AssetAccount, AssetTransaction, VaultStatus
from . import selectors, services, serializers
from contents.models import ValueToken

def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)

def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)

class VaultListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """참여 중인 금고 목록 조회"""
        vaults = selectors.get_vault_list(user=request.user)
        sync_asset_accounts([vault.asset for vault in vaults if vault.asset_id])
        serializer = serializers.VaultSerializer(vaults, many=True)
        return _success(data=serializer.data, message="금고 목록 조회 성공")

    def post(self, request):
        """금고 생성"""
        serializer = serializers.VaultCreateInputSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            vault = services.create_vault_service(
                creator_user=request.user,
                connection=data["connection"],
                vault_name=data["vault_name"],
                member_users=data["member_users"],
                threshold=data["threshold"],
                target_date=data.get("target_date"),
                target_amount=data.get("target_amount"),
            )
            return _success(
                data=serializers.VaultSerializer(vault).data,
                message="금고가 성공적으로 생성되었습니다.",
                status_code=status.HTTP_201_CREATED
            )
        except Exception as e:
            return _error(str(e))


class VaultDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, vault_id):
        """금고 상세 조회"""
        try:
            vault = selectors.get_vault_detail(vault_id=vault_id, user=request.user)  
            if vault.asset_id:
                sync_asset_account_balance(vault.asset)
            serializer = serializers.VaultSerializer(vault)
            return _success(data=serializer.data, message="금고 상세 조회 성공")
        except Exception as e:
            return _error(str(e))

    def patch(self, request, vault_id):
        """금고 이름 또는 상태 변경"""
        new_name = request.data.get('vault_name')
        new_status = request.data.get('status')
        new_threshold = request.data.get('threshold')
        try:
            if new_name:
                vault = services.update_vault_name_service(
                    vault_id=vault_id, user=request.user, new_name=new_name
                )
                message = f"금고 이름이 '{new_name}'으로 변경되었습니다."
            elif new_status:
                if new_status not in VaultStatus.values:
                    return _error("유효하지 않은 상태입니다.")
                vault = services.update_vault_status_service(
                    vault_id=vault_id, user=request.user, new_status=new_status
                )
                message = f"금고 상태가 {new_status}로 변경되었습니다."       
            elif new_threshold:
                vault = services.update_vault_threshold_service(
                    vault_id=vault_id, user=request.user, new_threshold=new_threshold
                )
                message = f"최소 승인수가 {new_threshold}로 변경되었습니다."
            else:
                return _error("변경할 항목(name 또는 status)을 입력해주세요.")

            return _success(data=serializers.VaultSerializer(vault).data, message=message)

        except Exception as e:
            return _error(str(e))

    # 2. 멤버 추가 (POST)
    def post(self, request, vault_id):
        """새로운 멤버 추가"""
        new_member_ids = request.data.get('user_ids')
        if not new_member_ids:
            return _error("추가할 유저 ID가 필요합니다.")

        try:
            vault = services.update_vault_member_service(
                vault_id=vault_id, user=request.user, member_users=new_member_ids
            )
            return _success(
                data=serializers.VaultSerializer(vault).data, 
                message="멤버가 성공적으로 추가되었습니다."
            )
        except Exception as e:
            return _error(str(e))

    # 3. 멤버 삭제 (DELETE)
    def delete(self, request, vault_id):
        """기존 멤버 삭제"""
        member_id = request.data.get('user_id')
        if not member_id:
            return _error("삭제할 멤버의 유저 ID가 필요합니다.")

        try:
            # member = get_object_or_404(User, id=member_id)
            vault = services.delete_vault_member_service(
                vault_id=vault_id, user=request.user, member=member_id
            )
            return _success(
                data=serializers.VaultSerializer(vault).data, 
                message="멤버가 금고에서 삭제되었습니다."
            )
        except Exception as e:
            return _error(str(e))

class VaultFilteredListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        connection_id = request.query_params.get('connection_id')
        sort_param = request.query_params.get('sort', 'newest')
        
        is_reverse = True if sort_param == 'newest' else False
        ordered_vaults = selectors.get_vault_filter(
            user=user,
            reverse=is_reverse,
            connection_id=connection_id,
        )
        sync_asset_accounts([vault.asset for vault in ordered_vaults if vault.asset_id])
  
        serializer = serializers.VaultSerializer(ordered_vaults, many=True)
        return _success(data=serializer.data, message="필터가 적용되었습니다.", status_code=status.HTTP_200_OK)

class TransactionUserOpView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, vault_id):
        """송금 제안을 위한 UserOperation 기본 데이터 요청"""
        to_address = request.query_params.get('to_address')
        amount = request.query_params.get('amount')
        
        if not to_address or not amount:
            return _error("to_address와 amount가 필수입니다.")

        try:
            # 0 소수점 규칙: amount는 정수형 문자열로 들어와야 함
            user_op_data = services.get_user_op_data_service(
                vault_id=vault_id, 
                to_address=to_address, 
                amount=int(amount)
            )
            return _success(data=user_op_data, message="UserOperation 데이터 생성 성공")
        except Exception as e:
            return _error(str(e))

class TransactionProposeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, vault_id):
        """송금 제안 등록 (서명 포함된 UserOperation 수신)"""
        # 프론트엔드에서 보낸 UserOperation 데이터 전체와 추가 정보를 받음
        user_op_data = request.data.get('user_op_data')
        to_address = request.data.get('to_address')
        amount = request.data.get('amount')
        description = request.data.get('description', '')

        if not user_op_data or not to_address or not amount:
            return _error("필수 데이터(user_op_data, to_address, amount)가 누락되었습니다.")
        
        try:
            tx = services.propose_transfer_service(
                vault_id=vault_id,
                proposer_user=request.user,
                to_address=to_address,
                amount=int(amount),
                description=description,
                user_op_data=user_op_data
            )
            return _success(
                data=serializers.AssetTransactionSerializer(tx).data,
                message="송금 제안이 성공적으로 등록되었습니다.",
                status_code=status.HTTP_201_CREATED
            )
        except Exception as e:
            return _error(str(e))

class TransactionApproveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, tx_id):
        """트랜잭션 승인(서명 추가)"""
        signature = request.data.get('signature')
        if not signature:
            return _error("서명이 필요합니다.")

        try:
            tx = services.approve_transaction_service(
                transaction_id=tx_id,
                user=request.user,
                signature=signature
            )
            return _success(data=serializers.AssetTransactionSerializer(tx).data, message="서명이 성공적으로 등록되었습니다.")
        except Exception as e:
            return _error(str(e))

class TransactionViewSet(viewsets.GenericViewSet):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = serializers.AssetTransactionSerializer

    def list(self, request, vault_id=None):
        """금고별 트랜잭션 목록 조회 (GET /vaults/{vault_id}/transactions/)"""
        try:
            transactions = selectors.get_transaction_list(vault_id=vault_id, user=request.user)
            serializer = self.get_serializer(transactions, many=True)
            return _success(data=serializer.data, message="트랜잭션 목록 조회 성공")
        except Exception as e:
            return _error(message=str(e))

    def retrieve(self, request, pk=None, vault_id=None):
        """특정 트랜잭션 상세 조회 (GET /vaults/{vault_id}/transactions/{pk}/)"""
        try:
            # pk가 tx_id 역할을 합니다.
            transaction = selectors.get_transaction_detail(tx_id=pk, user=request.user)
            serializer = self.get_serializer(transaction)
            return _success(data=serializer.data, message="트랜잭션 상세 조회 성공")
        except Exception as e:
            return _error(message=str(e))
