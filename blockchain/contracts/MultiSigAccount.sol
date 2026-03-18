// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0; // SSAFY 환경에 흔한 0.8.x 버전들과 호환되도록 설정

import "@account-abstraction/contracts/core/BaseAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@account-abstraction/contracts/core/EntryPoint.sol";

/**
 * @title MultiSigAccount
 * @dev OZ 4.9.3 및 AA 0.6.0 버전에 최적화된 멀티시그 계정입니다.
 */
contract MultiSigAccount is BaseAccount {
    using ECDSA for bytes32; // OZ 4.x에서는 ECDSA가 메시지 해싱(toEthSignedMessageHash) 기능까지 다 가지고 있습니다.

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
     * @dev 초기화 함수
     */
    function initialize(address[] memory _owners, uint256 _threshold) public {
        require(owners.length == 0, "Already initialized");
        require(_owners.length > 0 && _threshold > 0 && _threshold <= _owners.length, "Invalid threshold");
        
        owners = _owners;
        threshold = _threshold;
    }

    function _validateSignature(UserOperation calldata userOp, bytes32 userOpHash)
        internal virtual override returns (uint256 validationData) {
        
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        bytes calldata signatures = userOp.signature;
        
        require(signatures.length >= threshold * 65, "Not enough signatures");

        uint256 validSignaturesCount = 0;
        address lastSigner = address(0);

        for (uint256 i = 0; i < threshold; i++) {
            bytes calldata currentSignature = signatures[i * 65 : (i + 1) * 65];
            
            address signer = hash.recover(currentSignature);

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

    receive() external payable {}
}