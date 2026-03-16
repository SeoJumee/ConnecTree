// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/core/BaseAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/**
 * @title MultiSigAccount
 * @dev 지정된 정족수(Threshold) 이상의 서명이 있어야 트랜잭션이 실행되는 공동 지갑입니다.
 */
contract MultiSigAccount is BaseAccount {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    IEntryPoint private immutable _entryPoint;
    
    address[] public owners;
    uint256 public threshold;

    constructor(IEntryPoint anEntryPoint) {
        _entryPoint = anEntryPoint;
    }

    function entryPoint() public view virtual override returns (IEntryPoint) {
        return _entryPoint;
    }

    /**
     * @dev 팩토리가 지갑을 처음 배포할 때 소유자들과 정족수를 설정합니다.
     */
    function initialize(address[] memory _owners, uint256 _threshold) public {
        require(owners.length == 0, "Already initialized");
        require(_owners.length > 0 && _threshold > 0 && _threshold <= _owners.length, "Invalid threshold");
        
        owners = _owners;
        threshold = _threshold;
    }

    /**
     * [핵심: 공동 서명 검증 로직]
     * 장고 백엔드가 멤버들의 서명을 모아서 하나의 긴 바이트열(userOp.signature)로 만들어 보냅니다.
     * 이 함수는 그 바이트열을 쪼개어(65바이트씩) 서명자가 owners에 속하는지, 
     * 그리고 유효한 서명 개수가 threshold를 넘는지 검사합니다.
     */
    function _validateSignature(UserOperation calldata userOp, bytes32 userOpHash)
        internal virtual override returns (uint256 validationData) {
        
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        bytes calldata signatures = userOp.signature;
        
        // 서명의 개수가 threshold를 만족하는지 길이로 1차 확인 (1개의 ECDSA 서명은 65바이트)
        require(signatures.length >= threshold * 65, "Not enough signatures");

        uint256 validSignaturesCount = 0;
        address lastSigner = address(0);

        // threshold 개수만큼 서명을 하나씩 쪼개서 검증합니다.
        for (uint256 i = 0; i < threshold; i++) {
            bytes calldata currentSignature = signatures[i * 65 : (i + 1) * 65];
            address signer = hash.recover(currentSignature);

            // 1. 복구된 서명자가 owners 배열에 존재하는지 확인
            // 2. 중복 서명 방지를 위해 주소가 오름차순으로 정렬되어 들어왔는지 확인 (보안 기법)
            require(signer > lastSigner, "Invalid signer order or duplicate");
            require(isOwner(signer), "Signer is not an owner");

            lastSigner = signer;
            validSignaturesCount++;
        }

        if (validSignaturesCount < threshold) {
            return SIG_VALIDATION_FAILED;
        }

        return 0;
    }

    function isOwner(address account) internal view returns (bool) {
        for (uint256 i = 0; i < owners.length; i++) {
            if (owners[i] == account) {
                return true;
            }
        }
        return false;
    }

    function execute(address dest, uint256 value, bytes calldata func) external {
        _requireFromEntryPoint();
        (bool success, ) = dest.call{value: value}(func);
        require(success, "Transaction execution failed");
    }
}