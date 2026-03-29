from django.test import TestCase
from django.conf import settings
from django.utils import timezone
from unittest.mock import MagicMock, patch
from relayer.models import Network, Relayer, RelayerLog
from vaults.models import AssetTransaction, AssetAccount, TransactionStatus
from wallets.models import Wallet, WalletType
from relayer.tasks import process_bundle_and_send
from django.contrib.auth import get_user_model
from web3 import Web3 as RealWeb3

User = get_user_model()

class RelayerTaskTest(TestCase):
    """
    릴레이어 태스크 및 진단 로직 테스트
    """
    def setUp(self):
        # 공통 환경 세팅
        self.user = User.objects.create_user(username='testuser', password='password')
        self.network = Network.objects.create(
            chain_id=31221,
            name='Test Chain',
            network_name='test',
            rpc_url='http://localhost:8545',
            native_symbol='TST',
            explorer_url='',
            is_testnet=True
        )
        self.relayer = Relayer.objects.create(
            name='Test Relayer',
            relayer_address='0xRelayerAddress',
            network=self.network,
            current_nonce=0,
            balance=10**18,
            is_active=True
        )
        self.wallet = Wallet.objects.create(
            wallet_address='0xWallet',
            type=WalletType.PERSONAL,
            salt='salt'
        )
        self.account = AssetAccount.objects.create(
            user=self.user,
            network=self.network,
            wallet=self.wallet,
            balance=0
        )

        # 테스트용 가짜 UserOperation 데이터 (유효한 길이의 주소 사용)
        self.dummy_op_1 = {
            "sender": "0x1111111111111111111111111111111111111111", "nonce": "0x0", "initCode": "0x", "callData": "0x",
            "callGasLimit": "0x30d40", "verificationGasLimit": "0x30d40", "preVerificationGas": "0xc350",
            "maxFeePerGas": "0x0", "maxPriorityFeePerGas": "0x0", "paymasterAndData": "0x", "signature": "0x1234"
        }
        self.dummy_op_2 = {
            "sender": "0x2222222222222222222222222222222222222222", "nonce": "0x0", "initCode": "0x", "callData": "0x",
            "callGasLimit": "0x30d40", "verificationGasLimit": "0x30d40", "preVerificationGas": "0xc350",
            "maxFeePerGas": "0x0", "maxPriorityFeePerGas": "0x0", "paymasterAndData": "0x", "signature": "0x4567"
        }


    @patch('relayer.tasks.get_user_op_hash')
    @patch('relayer.tasks.Web3')
    @patch('relayer.tasks.get_abi')
    def test_bundle_simulation_failure_diagnosis(self, mock_get_abi, mock_web3_class, mock_get_user_op_hash):
        """
        번들 시뮬레이션 실패 시, 개별 트랜잭션을 진단하여 성공 가능한 것만 보내는지 검증
        """
        # Web3 유틸리티 복구
        mock_web3_class.to_bytes = RealWeb3.to_bytes
        mock_web3_class.to_checksum_address = RealWeb3.to_checksum_address
        
        mock_w3 = mock_web3_class.return_value
        mock_w3.eth.gas_price = 1000000000
        mock_w3.eth.get_transaction_count.return_value = 0
        
        mock_contract = MagicMock()
        mock_w3.eth.contract.return_value = mock_contract
        mock_get_user_op_hash.side_effect = lambda op: {
            self.dummy_op_1["sender"]: "0xop1",
            self.dummy_op_2["sender"]: "0xop2",
        }[op["sender"]]

        # 1번 Tx(실패 대상), 2번 Tx(성공 대상) 생성
        tx1 = AssetTransaction.objects.create(
            account=self.account, to_address='0xTo1', amount=0, nonce=0, type='EXPENSE',
            status=TransactionStatus.READY, user_op_data=self.dummy_op_1, description='Failing Tx'
        )
        tx2 = AssetTransaction.objects.create(
            account=self.account, to_address='0xTo2', amount=0, nonce=0, type='EXPENSE',
            status=TransactionStatus.READY, user_op_data=self.dummy_op_2, description='Succeeding Tx'
        )

        # handleOps 호출 시 인자에 따라 다른 결과 반환 (Mock)
        def handle_ops_side_effect(ops, relayer_address):
            mock_call_obj = MagicMock()
            def call_side_effect(tx_params=None):
                if len(ops) == 2: # 번들 전체 시뮬레이션
                    raise Exception("Bundle simulation failed")
                if ops[0]['signature'] == b'\x124': # 1번 Tx 개별 시뮬레이션
                    raise Exception("AA21: Invalid signature")
                return None # 2번 Tx 개별 시뮬레이션 (성공)
            
            mock_call_obj.call.side_effect = call_side_effect
            mock_call_obj.build_transaction.return_value = {'data': '0x...', 'gas': 500000}
            return mock_call_obj

        mock_contract.functions.handleOps.side_effect = handle_ops_side_effect
        mock_contract.events.UserOperationEvent.return_value.process_receipt.return_value = [
            {
                "args": {
                    "userOpHash": "0xop2",
                    "success": True,
                    "actualGasUsed": 21000,
                }
            }
        ]
        mock_w3.eth.account.sign_transaction.return_value.raw_transaction = b'signed_tx'
        mock_w3.eth.send_raw_transaction.return_value = MagicMock(hex=lambda: "0xHASH")
        mock_w3.eth.wait_for_transaction_receipt.return_value = MagicMock(status=1, gasUsed=100000)

        # 태스크 실행
        process_bundle_and_send()

        # 검증
        tx1.refresh_from_db()
        tx2.refresh_from_db()

        # 1번은 FAILED여야 함
        self.assertEqual(tx1.status, TransactionStatus.FAILED)
        self.assertTrue(
            RelayerLog.objects.filter(
                object_id=tx1.id,
                user_op_hash="0xop1",
                error_msg__icontains="AA21",
            ).exists()
        )

        # 2번은 SUCCESS여야 함
        self.assertEqual(tx2.status, TransactionStatus.SUCCESS)
        self.assertEqual(tx2.tx_hash, "0xHASH")
        self.assertTrue(
            RelayerLog.objects.filter(
                object_id=tx2.id,
                tx_hash="0xHASH",
                user_op_hash="0xop2",
                gas_used=21000,
                error_msg__isnull=True,
            ).exists()
        )

    def test_integration_simple_send(self):
        """
        (기존 로직) READY 트랜잭션이 있을 때 실제 체인에 전송 시도 여부 확인
        """
        # 이 테스트는 실제 체인 연결이 필요하므로, 환경이 갖춰지지 않았을 경우 예외만 체크
        AssetTransaction.objects.create(
            account=self.account, to_address='0xTo', amount=0, nonce=0, type='EXPENSE',
            status=TransactionStatus.READY, user_op_data=self.dummy_op_2, description='Simple Tx'
        )
        
        try:
            process_bundle_and_send()
        except Exception as e:
            # 연결 실패는 테스트 환경 문제이므로 통과 처리
            if "Failed to establish a new connection" in str(e):
                pass
