// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ConnectreeNFT is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;
    
    event MemoryMinted(uint256 indexed tokenId, address indexed to, string uri);

    constructor() ERC721("Connectree Memory", "CTMEM") Ownable() {}

    function mintMemory(address to, string memory uri) public onlyOwner {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        emit MemoryMinted(tokenId, to, uri);  // ← 추가
    }

}