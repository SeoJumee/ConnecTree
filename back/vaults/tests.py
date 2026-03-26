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

User = get_user_model()

class VaultServiceTest(TestCase):
    def setUp(self):
        # 1. 기본 데이터 설정
        self.creator = User.objects.create_user(username="creator", password="password123")
        self.member1 = User.objects.create_user(username="member1", password="password123")
        
        # 2. 유저들의 개인 지갑(Signer Address) 설정
        self.creator_signer = "0x" + "a" * 40
        self.member1_signer = "0x" + "b" * 40
        
        # 개인 지갑 Wallet 객체 생성
        w1 = Wallet.objects.create(wallet_address=self.creator_signer, type='PERSONAL')
        UserWalletMember.objects.create(wallet=w1, user=self.creator, signer_address=self.creator_signer)
        
        w2 = Wallet.objects.create(wallet_address=self.member1_signer, type='PERSONAL')
        UserWalletMember.objects.create(wallet=w2, user=self.member1, signer_address=self.member1_signer)

        # 3. 네트워크 및 연결 설정
        self.network = Network.objects.create(name="TestNet", chain_id=31221, is_active=True)
        self.connection = Connection.objects.create(name="TestConn", user=self.creator)

    @patch('vaults.services.factory_contract.functions.getAddress')
    @patch('vaults.services.w3.eth.get_code')
    @patch('vaults.services.entry_point_contract.functions.getNonce')
    @patch('vaults.services.w3.eth.gas_price')
    def test_vault_lifecycle(self, mock_gas_price, mock_get_nonce, mock_get_code, mock_get_address):
        """금고 생성 -> 송금 제안 -> 승인 -> READY 상태 전환 전체 흐름 테스트"""
        
        # Mock 설정
        mock_get_address.return_value.call.return_value = "0xPredictedVaultAddress"
        mock_get_code.return_value = Web3.to_bytes(hexstr="0x") # 아직 미배포 상태 가정
        mock_get_nonce.return_value.call.return_value = 0
        mock_gas_price.return_value = 1000000000 # 1 Gwei
        
        # 1. 금고 생성 (Threshold = 2)
        members = [self.creator, self.member1]
        vault = create_vault_service(
            creator_user=self.creator,
            connection=self.connection,
            vault_name="우리집금고",
            member_users=members,
            threshold=2
        )
        
        self.assertEqual(vault.vault_address, "0xPredictedVaultAddress")
        self.assertEqual(vault.members.count(), 2)
        self.assertEqual(vault.threshold, 2)
        self.assertIsNotNone(vault.asset) # AssetAccount 생성 확인

        # 2. 송금 제안 (Creator가 제안)
        dummy_signature = "0x" + "f" * 130 # 65 bytes hex
        asset_tx = propose_transfer_service(
            vault_id=vault.id,
            proposer_user=self.creator,
            account=vault.asset,
            to_address="0xRecipientAddress",
            amount=Web3.to_wei(0.1, 'ether'),
            description="간식비 송금",
            signature=dummy_signature
        )
        
        self.assertEqual(asset_tx.status, TransactionStatus.PENDING)
        self.assertEqual(asset_tx.approvals.count(), 1)

        # 3. 다른 멤버가 승인 (Member1)
        # 승인 시 정족수(2)가 채워지므로 내부적으로 _prepare_user_op_and_ready 호출됨
        approve_transaction_service(
            transaction_id=asset_tx.id,
            user=self.member1,
            signature=dummy_signature
        )
        
        # 4. 결과 검증 (READY 상태로 변경되었는지)
        asset_tx.refresh_from_db()
        self.assertEqual(asset_tx.status, TransactionStatus.READY)
        self.assertIsNotNone(asset_tx.user_op_data)
        
        # UserOperation 데이터에 initCode가 포함되었는지 확인 (첫 전송이므로)
        user_op = asset_tx.user_op_data
        self.assertNotEqual(user_op['initCode'], '0x')
        self.assertTrue(user_op['signature'].startswith('0x'))
        
        print(f"테스트 성공: 생성된 금고 주소 {vault.vault_address}")
        print(f"테스트 성공: 트랜잭션 상태 {asset_tx.status}")
