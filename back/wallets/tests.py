import json
from types import SimpleNamespace
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.urls import reverse
from eth_account import Account
from eth_account.messages import encode_defunct
from rest_framework import status
from rest_framework.test import APITestCase

from relayer.models import Network
from vaults.models import AssetAccount, AssetTransaction, TransactionStatus
from wallets.models import Wallet, WalletMember, WalletType
from wallets.services import (
    get_personal_transfer_op_service,
    get_wallet_signing_material_service,
    submit_personal_transfer_service,
)


User = get_user_model()
FIXED_USER_OP_HASH = "0x" + "11" * 32


def _sign_user_op(private_key, user_op_hash: str) -> str:
    signed = Account.sign_message(encode_defunct(hexstr=user_op_hash), private_key=private_key)
    return "0x" + signed.signature.hex()


class WalletApiTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            password="password123",
            email="test@test.com",
        )
        self.client.force_authenticate(user=self.user)

        signer = Account.create()
        self.wallet = Wallet.objects.create(
            wallet_address="0x" + "1" * 40,
            type="PERSONAL",
            salt="12345",
        )
        self.member = WalletMember.objects.create(
            wallet=self.wallet,
            user=self.user,
            signer_address=signer.address,
            encrypted_priv_key=json.dumps(Account.encrypt(signer.key.hex(), "password123", kdf="pbkdf2")),
            role="OWNER",
        )

    def test_signing_material_success(self):
        response = self.client.get(reverse("wallet-signing-material"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "success")
        self.assertEqual(response.data["data"]["wallet_address"], self.wallet.wallet_address)
        self.assertEqual(response.data["data"]["signer_address"], self.member.signer_address)
        self.assertEqual(response.data["data"]["encrypted_keystore"]["version"], 3)

    def test_signing_material_requires_wallet(self):
        new_user = User.objects.create_user(username="no_wallet", password="password123")
        self.client.force_authenticate(user=new_user)

        response = self.client.get(reverse("wallet-signing-material"))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_personal_transfer_send_validates_input(self):
        response = self.client.post(
            reverse("personal-transfer-send"),
            {"user_op_data": {}, "amount": 10},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error_code"], "INVALID_INPUT")

    @patch("wallets.views.services.submit_personal_transfer_service")
    def test_personal_transfer_send_success(self, mock_submit):
        mock_submit.return_value = SimpleNamespace(id="tx-1234")

        response = self.client.post(
            reverse("personal-transfer-send"),
            {
                "user_op_data": {
                    "sender": self.wallet.wallet_address,
                    "nonce": "0x1",
                    "initCode": "0x",
                    "callData": "0x1234",
                    "maxFeePerGas": "0x1",
                    "maxPriorityFeePerGas": "0x1",
                    "callGasLimit": "0x1",
                    "verificationGasLimit": "0x1",
                    "preVerificationGas": "0x1",
                    "paymasterAndData": "0x",
                    "signature": "0x" + "1" * 130,
                },
                "to_address": "0x" + "3" * 40,
                "amount": 10,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["data"]["tx_id"], "tx-1234")


class WalletServiceSignatureTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="signer-user",
            password="password123",
            email="signer@test.com",
        )
        self.signer = Account.create()
        self.other_signer = Account.create()

        self.wallet = Wallet.objects.create(
            wallet_address="0x" + "9" * 40,
            type="PERSONAL",
            salt="67890",
        )
        self.member = WalletMember.objects.create(
            wallet=self.wallet,
            user=self.user,
            signer_address=self.signer.address,
            encrypted_priv_key=json.dumps(Account.encrypt(self.signer.key.hex(), "password123", kdf="pbkdf2")),
            role="OWNER",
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
        self.asset_account = AssetAccount.objects.create(
            user=self.user,
            network=self.network,
            wallet=self.wallet,
            balance=0,
        )
        self.base_user_op = {
            "sender": self.wallet.wallet_address,
            "nonce": "0x1",
            "initCode": "0x",
            "callData": "0x1234",
            "callGasLimit": "0x30d40",
            "verificationGasLimit": "0x30d40",
            "preVerificationGas": "0xc350",
            "maxFeePerGas": "0x1",
            "maxPriorityFeePerGas": "0x1",
            "paymasterAndData": "0x",
            "signature": "0x",
            "userOpHash": FIXED_USER_OP_HASH,
        }

    def test_get_wallet_signing_material_service_parses_keystore(self):
        data = get_wallet_signing_material_service(self.user)

        self.assertEqual(data["wallet_address"], self.wallet.wallet_address)
        self.assertEqual(data["signer_address"], self.signer.address)
        self.assertIsInstance(data["encrypted_keystore"], dict)
        self.assertEqual(data["encrypted_keystore"]["version"], 3)

    def test_get_wallet_signing_material_service_uses_personal_wallet_only(self):
        user = User.objects.create_user(
            username="multi-wallet-user",
            password="password123",
            email="multi@test.com",
        )
        multisig_wallet = Wallet.objects.create(
            wallet_address="0x" + "7" * 40,
            type=WalletType.MULTISIG,
            salt="11111",
        )
        WalletMember.objects.create(
            wallet=multisig_wallet,
            user=user,
            signer_address="0x" + "6" * 40,
            role="OWNER",
        )

        personal_signer = Account.create()
        personal_wallet = Wallet.objects.create(
            wallet_address="0x" + "8" * 40,
            type=WalletType.PERSONAL,
            salt="22222",
        )
        WalletMember.objects.create(
            wallet=personal_wallet,
            user=user,
            signer_address=personal_signer.address,
            encrypted_priv_key=json.dumps(
                Account.encrypt(personal_signer.key.hex(), "password123", kdf="pbkdf2")
            ),
            role="OWNER",
        )

        data = get_wallet_signing_material_service(user)

        self.assertEqual(data["wallet_address"], personal_wallet.wallet_address)
        self.assertEqual(data["signer_address"], personal_signer.address)

    @patch("wallets.services.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    @patch("wallets.services.build_paymaster_and_data", return_value="0x" + "a" * 40)
    @patch("wallets.services._build_personal_init_code", return_value=b"")
    @patch("wallets.services.entry_point_contract")
    @patch("wallets.services.w3")
    def test_get_personal_transfer_op_service_includes_paymaster(
        self,
        mock_w3,
        mock_entry_point_contract,
        _mock_init_code,
        _mock_paymaster,
        _mock_hash,
    ):
        mock_entry_point_contract.functions.getNonce.return_value.call.return_value = 7
        mock_w3.eth.gas_price = 1234

        token_contract = SimpleNamespace(encode_abi=lambda *args, **kwargs: "0xfeed")
        account_contract = SimpleNamespace(encode_abi=lambda *args, **kwargs: "0xbeef")
        mock_w3.eth.contract.side_effect = [token_contract, account_contract]

        user_op = get_personal_transfer_op_service(
            self.user,
            "0x" + "d" * 40,
            50,
        )

        self.assertEqual(user_op["paymasterAndData"], "0x" + "a" * 40)
        self.assertEqual(user_op["userOpHash"], FIXED_USER_OP_HASH)
        self.assertEqual(user_op["nonce"], hex(7))

    @patch("integrations.blockchain.user_operations.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    def test_submit_personal_transfer_service_with_real_signature(self, _mock_hash):
        signed_user_op = {
            **self.base_user_op,
            "signature": _sign_user_op(self.signer.key, FIXED_USER_OP_HASH),
        }

        tx = submit_personal_transfer_service(
            user=self.user,
            user_op_data=signed_user_op,
            to_address="0x" + "d" * 40,
            amount=50,
        )

        self.assertEqual(tx.status, TransactionStatus.READY)
        self.assertEqual(tx.account_id, self.asset_account.id)
        self.assertNotIn("userOpHash", tx.user_op_data)
        self.assertEqual(tx.user_op_data["signature"], signed_user_op["signature"])
        self.assertTrue(AssetTransaction.objects.filter(id=tx.id).exists())

    @patch("integrations.blockchain.user_operations.get_user_op_hash", return_value=FIXED_USER_OP_HASH)
    def test_submit_personal_transfer_service_rejects_wrong_signer(self, _mock_hash):
        signed_user_op = {
            **self.base_user_op,
            "signature": _sign_user_op(self.other_signer.key, FIXED_USER_OP_HASH),
        }

        with self.assertRaises(ValidationError):
            submit_personal_transfer_service(
                user=self.user,
                user_op_data=signed_user_op,
                to_address="0x" + "d" * 40,
                amount=50,
            )
