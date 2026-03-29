import json
from unittest.mock import patch, MagicMock
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from web3 import Web3

from connections.models import Connection
from relayer.models import Network
from wallets.models import Wallet, WalletMember as UserWalletMember, WalletType
from vaults.models import Vault, VaultMember, AssetAccount, AssetTransaction, TransactionStatus, VaultRole
from vaults.services import create_vault_service, propose_transfer_service, approve_transaction_service
from vaults.serializers import VaultCreateInputSerializer, VaultSerializer

User = get_user_model()

class VaultServiceTest(TestCase):
    def setUp(self):
        # 1. 기본 데이터 설정
        self.creator = User.objects.create_user(username="creator", email="test@1",password="password123")
        self.member1 = User.objects.create_user(username="member1", email="test@2", password="password123")
        
        # 2. 유저들의 개인 지갑(Signer Address) 설정
        self.creator_signer = "0x" + "a" * 40
        self.member1_signer = "0x" + "b" * 40
        
        # 개인 지갑 Wallet 객체 생성
        w1 = Wallet.objects.create(wallet_address=self.creator_signer, type='PERSONAL')
        UserWalletMember.objects.create(wallet=w1, user=self.creator, signer_address=self.creator_signer)
        
        w2 = Wallet.objects.create(wallet_address=self.member1_signer, type='PERSONAL')
        UserWalletMember.objects.create(wallet=w2, user=self.member1, signer_address=self.member1_signer)

        # 3. 네트워크 및 연결 설정
        self.network = Network.objects.create(name="TestNet", chain_id=31221)
        self.connection = Connection.objects.create(name="TestConn")
        self.connection.members.set([self.creator])
        self.connection.members.add(self.member1)

    @patch('vaults.services.factory_contract')
    def test_vault_lifecycle(self, mock_factory):
        """금고 생성 -> 송금 제안 -> 승인 -> READY 상태 전환 전체 흐름 테스트"""
        
        # Mock 설정: factory_contract.functions.getAddress(...).call() -> 더미 주소
        predicted_address = "0x" + "c" * 40
        mock_factory.functions.getAddress.return_value.call.return_value = predicted_address
        
        # 1. 금고 생성 (Threshold = 2)
        members = [self.creator, self.member1]
        vault = create_vault_service(
            creator_user=self.creator,
            connection=self.connection,
            vault_name="우리집금고",
            member_users=members,
            threshold=2
        )
        
        self.assertEqual(vault.vault_address, predicted_address)
        self.assertEqual(vault.members.count(), 2)
        self.assertEqual(vault.threshold, 2)
        self.assertIsNotNone(vault.asset) # AssetAccount 생성 확인

        # 2. 송금 제안을 위한 UserOperation 데이터 생성 (Mocking 온체인 조회)
        to_address = "0xRecipientAddress"
        amount = 100 # SSF 토큰은 소수점이 없으므로 정수 단위 사용
        dummy_signature = "0x" + "f" * 130 # 65 bytes hex
        
        # 프론트엔드에서 생성해 보내주는 UserOperation 형태 모사
        user_op_data = {
            'sender': vault.vault_address,
            'nonce': hex(0),
            'initCode': '0x1234', # 실제로는 factory 호출 데이터가 들어감
            'callData': '0x5678', # 실제로는 execute 호출 데이터
            'signature': dummy_signature,
            'maxFeePerGas': hex(10**9),
            'maxPriorityFeePerGas': hex(10**9),
            'callGasLimit': hex(1000000),
            'verificationGasLimit': hex(600000),
            'preVerificationGas': hex(200000),
            'paymasterAndData': '0x'
        }

        # 2. 송금 제안 (Creator가 제안)
        asset_tx = propose_transfer_service(
            vault_id=vault.id,
            proposer_user=self.creator,
            to_address=to_address,
            amount=amount,
            description="간식비 송금",
            user_op_data=user_op_data
        )
        
        self.assertEqual(asset_tx.status, TransactionStatus.PENDING)
        self.assertEqual(asset_tx.approvals.count(), 1)

        # 3. 다른 멤버가 승인 (Member1)
        # 승인 시 정족수(2)가 채워지므로 내부적으로 READY 전환됨
        approve_transaction_service(
            transaction_id=asset_tx.id,
            user=self.member1,
            signature=dummy_signature
        )
        
        # 4. 결과 검증 (READY 상태로 변경되었는지)
        asset_tx.refresh_from_db()
        self.assertEqual(asset_tx.status, TransactionStatus.READY)
        self.assertIsNotNone(asset_tx.user_op_data)
        
        # UserOperation 데이터에 서명이 병합되었는지 확인
        user_op = asset_tx.user_op_data
        self.assertTrue(len(user_op['signature']) > len(dummy_signature))
        serializer = VaultSerializer(vault)
        print(f"테스트 성공: 생성된 금고 주소 {vault.vault_address}")
        print(f"테스트 성공: 생성된 금고 정보 {serializer.data}")
        print(f"테스트 성공: 트랜잭션 상태 {asset_tx.status}")
