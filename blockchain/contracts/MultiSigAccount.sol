// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/core/BaseAccount.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@account-abstraction/contracts/core/EntryPoint.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";

contract MultiSigAccount is BaseAccount {
    using ECDSA for bytes32;

    IEntryPoint private immutable _entryPoint;
    address public immutable factory; // 팩토리 주소 고정
    
    address[] public owners;
    mapping(address => bool) public isOwner; 
    uint256 public threshold;

    struct SessionKey {
        uint256 validUntil;
        uint256 allowance; // 인출 한도 추가
    }
    mapping(address => SessionKey) public sessionKeys;

    modifier onlyAccount() {
        require(msg.sender == address(this), "Only account can call");
        _;
    }

    constructor(IEntryPoint anEntryPoint, address _factory) {
        _entryPoint = anEntryPoint;
        factory = _factory;
    }

    function entryPoint() public view virtual override returns (IEntryPoint) {
        return _entryPoint;
    }

    function initialize(address[] memory _owners, uint256 _threshold) public {
        // 보안: 팩토리에서 호출되었거나 아직 초기화되지 않은 경우만 허용
        require(msg.sender == factory || owners.length == 0, "Unauthorized or already initialized");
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

    function registerSessionKey(address _sessionKey, uint256 _validUntil, uint256 _allowance) external onlyAccount {
        require(_validUntil > block.timestamp, "Invalid expiration time");
        sessionKeys[_sessionKey] = SessionKey(_validUntil, _allowance);
    }

    function _validateSignature(UserOperation calldata userOp, bytes32 userOpHash)
        internal virtual override returns (uint256 validationData) {
        
        bytes32 hash = userOpHash.toEthSignedMessageHash();
        bytes calldata signatures = userOp.signature;

        // 1. 세션 키 검증 (단일 서명 65바이트)
        if (signatures.length == 65) {
            address signer = hash.recover(signatures);
            SessionKey memory key = sessionKeys[signer];
            
            if (key.validUntil > block.timestamp) {
                if (userOp.callData.length >= 4) {
                    bytes4 selector = bytes4(userOp.callData[0:4]);
                    if (selector == this.execute.selector) {
                        (address dest, uint256 value, ) = abi.decode(userOp.callData[4:], (address, uint256, bytes));
                        require(dest != address(this), "Session key cannot modify account");
                        require(value <= key.allowance, "Exceeds session allowance");
                    }
                }
                return 0;
            }
        }
        
        // 2. 멀티시그 검증
        require(signatures.length >= threshold * 65, "Not enough signatures");

        address lastSigner = address(0);
        for (uint256 i = 0; i < threshold; i++) {
            bytes calldata currentSignature = signatures[i * 65 : (i + 1) * 65];
            address signer = hash.recover(currentSignature);
            require(signer > lastSigner, "Invalid signer order or duplicate");
            require(isOwner[signer], "Signer is not an owner");
 
            lastSigner = signer;
        }

        return 0;
    }

    function execute(address dest, uint256 value, bytes calldata func) external {
        _requireFromEntryPoint();
        (bool success, ) = dest.call{value: value}(func);
        require(success, "Transaction execution failed");
    }

    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    )    
    external pure returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }

    receive() external payable {}
}
