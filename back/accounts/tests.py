from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from relayer.models import Network
from vaults.models import AssetAccount, AssetTransaction, TransactionStatus, TransactionType
from wallets.models import Wallet, WalletMember, WalletType


User = get_user_model()


class UserWalletViewTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="wallet-user",
            email="wallet@test.com",
            password="password123",
            nickname="wallet-user",
        )
        self.client.force_authenticate(self.user)

        self.network = Network.objects.create(
            name="TestNet",
            network_name="testnet",
            chain_id=31221,
            native_symbol="TST",
            rpc_url="http://localhost:8545",
            explorer_url="",
            is_testnet=True,
        )
        self.wallet = Wallet.objects.create(
            wallet_address="0x" + "1" * 40,
            type=WalletType.PERSONAL,
            salt="12345",
            is_deployed=True,
        )
        WalletMember.objects.create(
            wallet=self.wallet,
            user=self.user,
            signer_address="0x" + "2" * 40,
            role="OWNER",
        )
        self.account = AssetAccount.objects.create(
            user=self.user,
            network=self.network,
            wallet=self.wallet,
            balance=250,
        )

    @patch("accounts.views.sync_asset_account_balance")
    def test_user_wallet_view_returns_balance_and_latest_first_transactions(self, mock_sync):
        mock_sync.side_effect = lambda account: account

        older_tx = AssetTransaction.objects.create(
            account=self.account,
            to_address="0x" + "3" * 40,
            amount=10,
            nonce=1,
            type=TransactionType.EXPENSE,
            status=TransactionStatus.SUCCESS,
            tx_hash="0xold",
            description="older tx",
        )
        newer_tx = AssetTransaction.objects.create(
            account=self.account,
            to_address="0x" + "4" * 40,
            amount=20,
            nonce=2,
            type=TransactionType.INCOME,
            status=TransactionStatus.SUCCESS,
            tx_hash="0xnew",
            description="newer tx",
        )

        AssetTransaction.objects.filter(id=older_tx.id).update(
            created_at=timezone.now() - timedelta(days=1)
        )
        AssetTransaction.objects.filter(id=newer_tx.id).update(created_at=timezone.now())

        response = self.client.get(reverse("user-wallet"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "success")
        self.assertEqual(response.data["data"]["wallet_address"], self.wallet.wallet_address)
        self.assertEqual(response.data["data"]["balance"], "250.000000000000000000")
        self.assertEqual(response.data["data"]["network_symbol"], self.network.native_symbol)
        self.assertEqual(len(response.data["data"]["transactions"]), 2)
        self.assertEqual(response.data["data"]["transactions"][0]["id"], str(newer_tx.id))
        self.assertEqual(response.data["data"]["transactions"][1]["id"], str(older_tx.id))

    def test_user_wallet_view_returns_404_without_personal_wallet(self):
        other_user = User.objects.create_user(
            username="no-wallet-user",
            email="no-wallet@test.com",
            password="password123",
            nickname="no-wallet-user",
        )
        self.client.force_authenticate(other_user)

        response = self.client.get(reverse("user-wallet"))

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["error_code"], "WALLET_NOT_FOUND")

    @patch("accounts.views.sync_asset_account_balance")
    def test_user_wallet_view_syncs_balance_before_response(self, mock_sync):
        def _sync(account):
            account.balance = Decimal("777.000000000000000000")
            return account

        mock_sync.side_effect = _sync

        response = self.client.get(reverse("user-wallet"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["data"]["balance"], "777.000000000000000000")
        mock_sync.assert_called_once()
