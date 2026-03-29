import logging
from django.core.management.base import BaseCommand
from django.conf import settings
from web3 import Web3
from wallets.models import Wallet
from vaults.models import Vault
from integrations.blockchain.client import get_web3

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = '릴레이어 지갑에서 모든 사용자 지갑과 금고로 SSF 토큰을 분배합니다.'

    def add_arguments(self, parser):
        parser.add_argument('amount', type=int, help='각 지갑에 보낼 SSF 토큰 양 (소수점 없이 정수로 입력)')

    def handle(self, *args, **options):
        amount_ssf = options['amount']
        w3 = get_web3()
        ssf_address = getattr(settings, 'SSF_TOKEN_ADDRESS', None)
        relayer_priv_key = getattr(settings, 'RELAYER_PRIVATE_KEY', None)

        if not ssf_address or not relayer_priv_key:
            self.stderr.write(self.style.ERROR('SSF_TOKEN_ADDRESS 또는 RELAYER_PRIVATE_KEY가 설정되지 않았습니다.'))
            return

        # ERC20 최소 ABI
        ERC20_ABI = [
            {
                "constant": False,
                "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}],
                "name": "transfer",
                "outputs": [{"name": "", "type": "bool"}],
                "type": "function"
            }
        ]

        token_contract = w3.eth.contract(address=Web3.to_checksum_address(ssf_address), abi=ERC20_ABI)
        relayer_account = w3.eth.account.from_key(relayer_priv_key)
        amount_to_send = amount_ssf 

        # 모든 사용자 지갑 주소와 금고 주소 수집
        wallet_addresses = list(Wallet.objects.values_list('wallet_address', flat=True))
        vault_addresses = list(Vault.objects.values_list('vault_address', flat=True))
        all_targets = list(set(wallet_addresses + vault_addresses))

        self.stdout.write(self.style.SUCCESS(f'총 {len(all_targets)}개의 주소로 각각 {amount_to_send} SSF 전송을 시작합니다.'))
        nonce = w3.eth.get_transaction_count(relayer_account.address)
        chain_id = int(getattr(settings, 'CHAIN_ID', w3.eth.chain_id))

        for target in all_targets:
            try:
                checksum_target = Web3.to_checksum_address(target)
                tx = token_contract.functions.transfer(
                    checksum_target, 
                    amount_to_send
                ).build_transaction({
                    'from': relayer_account.address,
                    'nonce': nonce,
                    'gas': 500000,
                    'gasPrice': w3.eth.gas_price,
                    'chainId': chain_id
                })
                
                signed_tx = w3.eth.account.sign_transaction(tx, relayer_priv_key)
                tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
                
                self.stdout.write(self.style.SUCCESS(f'✅ 전송 완료: {target} (Hash: {tx_hash.hex()})'))
                nonce += 1
            except Exception as e:
                self.stderr.write(self.style.ERROR(f'❌ 전송 실패: {target} - {str(e)}'))

        self.stdout.write(self.style.SUCCESS('🎉 모든 전송 작업이 완료되었습니다.'))