from __future__ import annotations

from typing import Any

from django.conf import settings
from django.core.exceptions import ValidationError
from eth_abi import encode
from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3


w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
ENTRY_POINT_ADDRESS = Web3.to_checksum_address(
    getattr(settings, "ENTRY_POINT_ADDRESS", "0x0000000000000000000000000000000000000000")
)


def hex_to_bytes(data: Any) -> bytes:
    if isinstance(data, str) and data.startswith("0x"):
        return Web3.to_bytes(hexstr=data)
    if isinstance(data, bytes):
        return data
    raise ValidationError("hex 문자열 또는 bytes 형식의 UserOperation 필드가 필요합니다.")


def hex_to_int(data: Any) -> int:
    if isinstance(data, str) and data.startswith("0x"):
        return int(data, 16)
    if isinstance(data, int):
        return data
    raise ValidationError("16진수 문자열 또는 int 형식의 UserOperation 필드가 필요합니다.")


def format_user_op(op_dict: dict[str, Any]) -> dict[str, Any]:
    return {
        "sender": Web3.to_checksum_address(op_dict["sender"]),
        "nonce": hex_to_int(op_dict["nonce"]),
        "initCode": hex_to_bytes(op_dict["initCode"]),
        "callData": hex_to_bytes(op_dict["callData"]),
        "callGasLimit": hex_to_int(op_dict["callGasLimit"]),
        "verificationGasLimit": hex_to_int(op_dict["verificationGasLimit"]),
        "preVerificationGas": hex_to_int(op_dict["preVerificationGas"]),
        "maxFeePerGas": hex_to_int(op_dict["maxFeePerGas"]),
        "maxPriorityFeePerGas": hex_to_int(op_dict["maxPriorityFeePerGas"]),
        "paymasterAndData": hex_to_bytes(op_dict.get("paymasterAndData", "0x")),
        "signature": hex_to_bytes(op_dict.get("signature", "0x")),
    }


def _get_chain_id() -> int:
    configured_chain_id = getattr(settings, "CHAIN_ID", None)
    if configured_chain_id not in (None, ""):
        return int(configured_chain_id)
    return int(w3.eth.chain_id)


def get_user_op_hash(user_op_data: dict[str, Any]) -> str:
    formatted_user_op = format_user_op(user_op_data)

    packed_user_op = encode(
        [
            "address",
            "uint256",
            "bytes32",
            "bytes32",
            "uint256",
            "uint256",
            "uint256",
            "uint256",
            "uint256",
            "bytes32",
        ],
        [
            formatted_user_op["sender"],
            formatted_user_op["nonce"],
            Web3.keccak(formatted_user_op["initCode"]),
            Web3.keccak(formatted_user_op["callData"]),
            formatted_user_op["callGasLimit"],
            formatted_user_op["verificationGasLimit"],
            formatted_user_op["preVerificationGas"],
            formatted_user_op["maxFeePerGas"],
            formatted_user_op["maxPriorityFeePerGas"],
            Web3.keccak(formatted_user_op["paymasterAndData"]),
        ],
    )
    user_op_struct_hash = Web3.keccak(packed_user_op)

    final_payload = encode(
        ["bytes32", "address", "uint256"],
        [user_op_struct_hash, ENTRY_POINT_ADDRESS, _get_chain_id()],
    )
    return Web3.to_hex(Web3.keccak(final_payload))


def recover_user_op_signer(*, user_op_data: dict[str, Any], signature: str) -> str:
    user_op_hash = get_user_op_hash(user_op_data)
    recovered = Account.recover_message(
        encode_defunct(hexstr=user_op_hash),
        signature=signature,
    )
    return Web3.to_checksum_address(recovered)


def validate_user_op_signature(
    *,
    expected_signer: str,
    user_op_data: dict[str, Any],
    signature: str,
) -> str:
    if not signature or not isinstance(signature, str) or not signature.startswith("0x"):
        raise ValidationError("서명(signature)은 0x로 시작하는 hex 문자열이어야 합니다.")

    try:
        recovered = recover_user_op_signer(user_op_data=user_op_data, signature=signature)
    except Exception as exc:
        raise ValidationError(f"UserOperation 서명을 검증할 수 없습니다: {exc}") from exc

    if recovered.lower() != Web3.to_checksum_address(expected_signer).lower():
        raise ValidationError("서명자가 현재 사용자의 지갑과 일치하지 않습니다.")

    return recovered
