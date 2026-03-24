// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/core/BaseAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@account-abstraction/contracts/core/EntryPoint.sol";

contract MultiSigAccount is BaseAccount {
    using ECDSA for bytes32;

    IEntryPoint private immutable _entryPoint;
    
    address[] public owners;
    mapping(address => bool) public isOwner; // 가스비 절감을 위해 매핑 추가
    uint256 public threshold;

    mapping(address => uint256) public sessionKeys;

    modifier onlyAccount() {
        require(msg.sender == address(this), "Only account can call");
        _;
    }

    constructor(IEntryPoint anEntryPoint) {
        _entryPoint = anEntryPoint;
    }

    function entryPoint() public view virtual override returns (IEntryPoint) {
        return _entryPoint;
    }

    function initialize(address[] memory _owners, uint256 _threshold) public {
        require(owners.length == 0, "Already initialized");
        require(_owners.length > 0, "At least one owner required");
        
        if (_owners.length == 1) {
            require(_threshold == 1, "Personal wallet threshold must be 1");
        } else {
            require(_threshold > 0 && _threshold <= _owners.length, "Invalid threshold");
        }
        
        for (uint256 i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0), "Invalid owner");
            require(!isOwner[owner], "Duplicate owner");
            isOwner[owner] = true;
            owners.push(owner);
        }
        threshold = _threshold;
    }

    function registerSessionKey(address _sessionKey, uint256 _validUntil) external onlyAccount {
        require(_validUntil > block.timestamp, "Invalid expiration time");
        sessionKeys[_sessionKey] = _validUntil;
    }

    function _validateSignature(UserOperation calldata userOp, bytes32 userOpHash)
        internal virtual override returns (uint256 validationData) {
        
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        bytes calldata signatures = userOp.signature;

        if (signatures.length == 65) {
            address signer = hash.recover(signatures);
            if (sessionKeys[signer] > block.timestamp) {
                if (userOp.callData.length >= 4) {
                    bytes4 selector = bytes4(userOp.callData[0:4]);
                    if (selector == this.execute.selector) {
                        (address dest, , ) = abi.decode(userOp.callData[4:], (address, uint256, bytes));
                        require(dest != address(this), "Session key cannot call account itself");
                    }
                }
                return 0;
            }
        }
        
        require(signatures.length >= threshold * 65, "Not enough signatures");

        address lastSigner = address(0);
        for (uint256 i = 0; i < threshold; i++) {
            bytes calldata currentSignature = signatures[i * 65 : (i + 1) * 65];
            address signer = hash.recover(currentSignature);
            require(signer > lastSigner, "Invalid signer order or duplicate");
            require(isOwner[signer], "Signer is not an owner");
 // 수정됨
            lastSigner = signer;
        }

        return 0;
    }

    function execute(address dest, uint256 value, bytes calldata func) external {
        _requireFromEntryPoint();
        (bool success, ) = dest.call{value: value}(func);
        require(success, "Transaction execution failed");
    }

    receive() external payable {}
}
