from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase
from django.urls import reverse
from eth_account import Account
from eth_account.messages import encode_defunct
from rest_framework import status
from rest_framework.test import APITestCase

from connections.models import Connection
from relayer.models import Network
from vaults.models import (
    AssetAccount,
    AssetTransaction,
    TransactionStatus,
    Vault,
    VaultMember,
    VaultRole,
    VaultStatus,
)
from vaults.services import (
    approve_transaction_service,
    create_vault_service,
    delete_vault_member_service,
    get_user_op_data_service,
    propose_transfer_service,
    update_vault_member_service,
    update_vault_threshold_service,
)
from vaults.serializers import AssetTransactionSerializer
from wallets.models import Wallet, WalletMember as UserWalletMember, WalletType


User = get_user_model()
FIXED_USER_OP_HASH = "0x" + "22" * 32


def _sign_user_op(private_key, user_op_hash: str) -> str:
    signed = Account.sign_message(encode_defunct(hexstr=user_op_hash), private_key=private_key)
    return "0x" + signed.signature.hex()


class VaultServiceTest(TestCase):
    def setUp(self):
        self.creator = User.objects.create_user(
            username="creator",
            email="creator@test.com",
            password="password123",
        )
        self.member1 = User.objects.create_user(
            username="member1",
            email="member1@test.com",
            password="password123",
        )
        self.member2 = User.objects.create_user(
            username="member2",
            email="member2@test.com",
            password="password123",
        )

        self.creator_signer = Account.create()
        self.member1_signer = Account.create()
        self.member2_signer = Account.create()

        creator_wallet = Wallet.objects.create(wallet_address=self.creator_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=creator_wallet,
            user=self.creator,
            signer_address=self.creator_signer.address,
        )

        member1_wallet = Wallet.objects.create(wallet_address=self.member1_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=member1_wallet,
            user=self.member1,
            signer_address=self.member1_signer.address,
        )

        member2_wallet = Wallet.objects.create(wallet_address=self.member2_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=member2_wallet,
            user=self.member2,
            signer_address=self.member2_signer.address,
        )

        self.network = Network.objects.create(
            name="TestNet",
            network_name="testnet",
            chain_id=31221,
            native_symbol="TST",
            rpc_url="http://localhost:8545",
            explorer_url="",
            is_testnet=True,
        )
        self.connection = Connection.objects.create(name="TestConn")
        self.connection.members.set([self.creator, self.member1, self.member2])

    @patch("vaults.services.get_default_network")
    @patch("vaults.services.factory_contract")
    def test_create_vault_service_success(self, mock_factory, mock_get_default_network):
        mock_get_default_network.return_value = self.network
        predicted_address = "0x" + "c" * 40
        mock_factory.functions.getAddress.return_value.call.return_value = predicted_address

        vault = create_vault_service(
            creator_user=self.creator,
            connection=self.connection,
            vault_name="우리집금고",
            member_users=[self.creator, self.member1],
            threshold=2,
        )

        self.assertEqual(vault.vault_address, predicted_address)
        self.assertEqual(vault.threshold, 2)
        self.assertEqual(vault.members.count(), 2)
        self.assertEqual(vault.asset.network_id, self.network.id)


class VaultSignatureFlowTest(TestCase):
    def setUp(self):
        self.creator = User.objects.create_user(
            username="vault_creator",
            email="vault_creator@test.com",
            password="password123",
        )
        self.member = User.objects.create_user(
            username="vault_member",
            email="vault_member@test.com",
            password="password123",
        )
        self.outsider = User.objects.create_user(
            username="outsider",
            email="outsider@test.com",
            password="password123",
        )

        self.creator_signer = Account.create()
        self.member_signer = Account.create()
        self.outsider_signer = Account.create()

        creator_wallet = Wallet.objects.create(wallet_address=self.creator_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=creator_wallet,
            user=self.creator,
            signer_address=self.creator_signer.address,
        )

        member_wallet = Wallet.objects.create(wallet_address=self.member_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=member_wallet,
            user=self.member,
            signer_address=self.member_signer.address,
        )

        outsider_wallet = Wallet.objects.create(wallet_address=self.outsider_signer.address, type=WalletType.PERSONAL)
        UserWalletMember.objects.create(
            wallet=outsider_wallet,
            user=self.outsider,
            signer_address=self.outsider_signer.address,
        )

        self.network = Network.objects.create(
            name="FlowNet",
            network_name="flownet",
            chain_id=41221,
            native_symbol="TST",
            rpc_url="http://localhost:8545",
            explorer_url="",
            is_testnet=True,
        )
        self.vault_wallet = Wallet.objects.create(
            wallet_address="0x" + "9" * 40,
            type=WalletType.MULTISIG,
            salt="123456",
        )
        self.asset_account = AssetAccount.objects.create(
            user=self.creator,
            network=self.network,
            wallet=self.vault_wallet,
            balance=0,
        )
        self.connection = Connection.objects.create(name="Family")
        self.connection.members.set([self.creator, self.member])
        self.vault = Vault.objects.create(
            asset=self.asset_account,
            connection=self.connection,
            vault_name="공동 금고",
            vault_address=self.vault_wallet.wallet_address,
            total_signers=2,
            threshold=2,
            vault_status=VaultStatus.ACTIVE,
        )
        self.creator_member = VaultMember.objects.create(
            vault=self.vault,
            user=self.creator,
            role=VaultRole.ADMIN,
        )
        self.member_member = VaultMember.objects.create(
            vault=self.vault,
            user=self.member,
            role=VaultRole.MEMBER,
        )
        self.base_user_op = {
            "sender": self.vault.vault_address,
            "nonce": "0x0",
            "initCode": "0x",
            "callData": "0x5678",
            "callGasLimit": "0x30d40",
            "verificationGasLimit": "0x30d40",
            "preVerificationGas": "0xc350",
            "maxFeePerGas": "0x1",
            "maxPriorityFeePerGas": "0x1",
            "paymasterAndData": "0x",
            "signature": "0x",
            "userOpHash": FIXED_USER_OP_HASH,
        }

    @patch("integrations.blockchain.user_operations.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    def test_vault_propose_and_approve_with_real_signatures(self, _mock_hash):
        proposer_user_op = {
            **self.base_user_op,
            "signature": _sign_user_op(self.creator_signer.key, FIXED_USER_OP_HASH),
        }

        asset_tx = propose_transfer_service(
            vault_id=self.vault.id,
            proposer_user=self.creator,
            to_address="0x" + "d" * 40,
            amount=100,
            description="공동 지출",
            user_op_data=proposer_user_op,
        )

        self.assertEqual(asset_tx.status, TransactionStatus.PENDING)
        self.assertEqual(asset_tx.approvals.count(), 1)
        self.assertNotIn("userOpHash", asset_tx.user_op_data)

        approve_transaction_service(
            transaction_id=asset_tx.id,
            user=self.member,
            signature=_sign_user_op(self.member_signer.key, FIXED_USER_OP_HASH),
        )

        asset_tx.refresh_from_db()
        self.assertEqual(asset_tx.status, TransactionStatus.READY)
        self.assertEqual(asset_tx.approvals.count(), 2)
        self.assertTrue(
            len(asset_tx.user_op_data["signature"]) > len(proposer_user_op["signature"])
        )

    @patch("integrations.blockchain.user_operations.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    def test_vault_propose_rejects_invalid_signature(self, _mock_hash):
        invalid_user_op = {
            **self.base_user_op,
            "signature": _sign_user_op(self.outsider_signer.key, FIXED_USER_OP_HASH),
        }

        with self.assertRaises(ValidationError):
            propose_transfer_service(
                vault_id=self.vault.id,
                proposer_user=self.creator,
                to_address="0x" + "d" * 40,
                amount=100,
                description="잘못된 서명",
                user_op_data=invalid_user_op,
            )

    @patch("integrations.blockchain.user_operations.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    def test_vault_approve_rejects_invalid_signature(self, _mock_hash):
        proposer_user_op = {
            **self.base_user_op,
            "signature": _sign_user_op(self.creator_signer.key, FIXED_USER_OP_HASH),
        }
        asset_tx = propose_transfer_service(
            vault_id=self.vault.id,
            proposer_user=self.creator,
            to_address="0x" + "d" * 40,
            amount=100,
            description="공동 지출",
            user_op_data=proposer_user_op,
        )

        with self.assertRaises(ValidationError):
            approve_transaction_service(
                transaction_id=asset_tx.id,
                user=self.member,
                signature=_sign_user_op(self.outsider_signer.key, FIXED_USER_OP_HASH),
            )

    def test_asset_transaction_serializer_exposes_proposer(self):
        asset_tx = AssetTransaction.objects.create(
            account=self.asset_account,
            to_address="0x" + "d" * 40,
            amount=100,
            nonce=0,
            type="EXPENSE",
            status=TransactionStatus.PENDING,
            user_op_data={"sender": self.vault.vault_address},
            description="serializer check",
        )
        asset_tx.vaultdetail_set.create(
            vault=self.vault,
            proposer=self.creator,
            call_data="0x1234",
            safe_tx_hash="",
        )

        serialized = AssetTransactionSerializer(asset_tx).data

        self.assertEqual(serialized["proposer"], self.creator.username)

    def test_update_vault_member_service_blocks_unsynced_member_change(self):
        with self.assertRaisesMessage(ValidationError, "온체인 멀티시그 동기화"):
            update_vault_member_service(
                vault_id=self.vault.id,
                user=self.creator,
                member_users=[self.member.id, self.outsider.id],
            )

    def test_delete_vault_member_service_blocks_unsynced_member_change(self):
        with self.assertRaisesMessage(ValidationError, "온체인 멀티시그 동기화"):
            delete_vault_member_service(
                vault_id=self.vault.id,
                user=self.creator,
                member=self.member.id,
            )

    def test_update_vault_threshold_service_blocks_unsynced_threshold_change(self):
        with self.assertRaisesMessage(ValidationError, "온체인 멀티시그 동기화"):
            update_vault_threshold_service(
                vault_id=self.vault.id,
                user=self.creator,
                new_threshold=1,
            )

    @patch("vaults.services.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    @patch("vaults.services.build_paymaster_and_data", return_value="0x" + "b" * 40)
    @patch("vaults.services.entry_point_contract")
    @patch("vaults.services.w3")
    def test_get_user_op_data_service_includes_paymaster(
        self,
        mock_w3,
        mock_entry_point_contract,
        _mock_paymaster,
        _mock_hash,
    ):
        mock_w3.eth.get_code.return_value = b"\x01"
        mock_w3.eth.gas_price = 4321
        mock_entry_point_contract.functions.getNonce.return_value.call.return_value = 3

        token_contract = type("TokenContract", (), {"encode_abi": lambda *args, **kwargs: "0xfeed"})()
        account_contract = type("AccountContract", (), {"encode_abi": lambda *args, **kwargs: "0xbeef"})()
        mock_w3.eth.contract.side_effect = [token_contract, account_contract]

        user_op = get_user_op_data_service(
            self.vault.id,
            "0x" + "d" * 40,
            100,
        )

        self.assertEqual(user_op["paymasterAndData"], "0x" + "b" * 40)
        self.assertEqual(user_op["userOpHash"], FIXED_USER_OP_HASH)
        self.assertEqual(user_op["nonce"], hex(3))


class VaultCreateApiTest(APITestCase):
    def setUp(self):
        self.creator = User.objects.create_user(
            username="api_creator",
            email="api_creator@test.com",
            password="password123",
        )
        self.member = User.objects.create_user(
            username="api_member",
            email="api_member@test.com",
            password="password123",
        )
        self.outsider = User.objects.create_user(
            username="api_outsider",
            email="api_outsider@test.com",
            password="password123",
        )

        for user in (self.creator, self.member, self.outsider):
            signer = Account.create()
            wallet = Wallet.objects.create(
                wallet_address=signer.address,
                type=WalletType.PERSONAL,
                salt=str(int(user.id.int % 10_000) + 1),
            )
            UserWalletMember.objects.create(
                wallet=wallet,
                user=user,
                signer_address=signer.address,
            )

        self.network = Network.objects.create(
            name="ApiNet",
            network_name="apinet",
            chain_id=51221,
            native_symbol="TST",
            rpc_url="http://localhost:8545",
            explorer_url="",
            is_testnet=True,
        )
        self.connection = Connection.objects.create(name="API Connection")
        self.connection.members.set([self.creator, self.member])
        self.client.force_authenticate(self.creator)

    @patch("vaults.services.get_default_network")
    @patch("vaults.services.factory_contract")
    def test_create_vault_allows_threshold_including_creator(self, mock_factory, mock_get_default_network):
        mock_get_default_network.return_value = self.network
        mock_factory.functions.getAddress.return_value.call.return_value = "0x" + "a" * 40

        response = self.client.post(
            reverse("vault-list-create"),
            {
                "connection_id": str(self.connection.id),
                "vault_name": "Team Vault",
                "member_ids": [str(self.member.id)],
                "threshold": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["data"]["threshold"], 2)
        self.assertEqual(len(response.data["data"]["members"]), 2)

    def test_create_vault_rejects_non_connection_member(self):
        response = self.client.post(
            reverse("vault-list-create"),
            {
                "connection_id": str(self.connection.id),
                "vault_name": "Invalid Vault",
                "member_ids": [str(self.outsider.id)],
                "threshold": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("member_ids", response.data)

    def test_create_vault_rejects_creator_outside_connection(self):
        self.client.force_authenticate(self.outsider)

        response = self.client.post(
            reverse("vault-list-create"),
            {
                "connection_id": str(self.connection.id),
                "vault_name": "Invalid Vault",
                "member_ids": [str(self.member.id)],
                "threshold": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("connection_id", response.data)
