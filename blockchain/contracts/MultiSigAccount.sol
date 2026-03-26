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

    /**
     * @dev 새로운 멤버(Owner)를 추가합니다.
     * @param newOwner 추가할 지갑 주소
     */
    function addOwner(address newOwner) external onlyAccount {
        require(newOwner != address(0), "Invalid owner address");
        require(!isOwner[newOwner], "Already an owner");

        isOwner[newOwner] = true;
        owners.push(newOwner);
    }

    /**
     * @dev 기존 멤버를 삭제하고, 필요에 따라 threshold를 조정합니다.
     * @param ownerToRemove 삭제할 지갑 주소
     * @param newThreshold 멤버 삭제 후 새롭게 적용할 서명 기준치
     */
    function removeOwner(address ownerToRemove, uint256 newThreshold) external onlyAccount {
        require(isOwner[ownerToRemove], "Address is not an owner");
        require(owners.length - 1 >= newThreshold, "New threshold is too high");
        require(newThreshold > 0, "Threshold must be at least 1");

        // 1. 매핑에서 권한 제거
        isOwner[ownerToRemove] = false;

        // 2. 배열에서 삭제 (가장 마지막 요소와 자리를 바꾼 뒤 pop)
        for (uint256 i = 0; i < owners.length; i++) {
            if (owners[i] == ownerToRemove) {
                owners[i] = owners[owners.length - 1];
                owners.pop();
                break;
            }
        }

        // 3. 기준치 업데이트
        threshold = newThreshold;
    }

    /**
     * @dev 서명 기준치(Threshold)만 단독으로 변경합니다.
     * @param newThreshold 새롭게 적용할 서명 기준치
     */
    function changeThreshold(uint256 newThreshold) external onlyAccount {
        require(newThreshold > 0 && newThreshold <= owners.length, "Invalid threshold");
        threshold = newThreshold;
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
