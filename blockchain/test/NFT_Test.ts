import { describe, it } from "node:test";
import assert from "node:assert";
import hre from "hardhat";
import { encodeFunctionData, parseGwei, parseEther, concat, Hex } from "viem"; // 🔥 parseEther 추가

describe("NFT 발급 및 멀티시그 연동 테스트 (Viem)", function () {
  
  // beforeEach 대신 fixture 패턴 사용 (Hardhat 환경 초기화 문제 해결)
  async function deployFixture() {
    const { viem } = await hre.network.connect();
    const publicClient = await viem.getPublicClient();
    const walletClients = await viem.getWalletClients();
    
    // 테스트용 계정 세팅
    const owner1 = walletClients[0];
    const owner2 = walletClients[1];
    const receiver = walletClients[2];

    // 1. EntryPoint 배포
    const entryPoint = await viem.deployContract("EntryPoint" as any);
    
    // 2. MultiSig 배포 및 초기화
    const multiSig = await viem.deployContract("MultiSigAccount" as any, [
      entryPoint.address,
      owner1.account.address
    ]);

    await multiSig.write.initialize([
      [owner1.account.address, owner2.account.address],
      2n
    ]);

    // 🔥 [핵심 수정] Hardhat 로컬 테스트 통과를 위한 가스비(ETH) 강제 주입
    // (실제 프라이빗 체인 배포 시에는 가스비가 0이므로 없어도 무방한 코드입니다)
    await owner1.sendTransaction({
      to: multiSig.address,
      value: parseEther("1.0")
    });

    // 3. NFT 컨트랙트 배포
    const nft = await viem.deployContract("ConnectreeNFT" as any);

    return { viem, publicClient, owner1, owner2, receiver, entryPoint, multiSig, nft };
  }

  it("1. 멀티시그 주소로 NFT를 민팅하고, 멀티시그를 통해 전송해야 한다", async function () {
    const { owner1, owner2, receiver, entryPoint, multiSig, nft } = await deployFixture();

    // [STEP 1] NFT 민팅 (MultiSig 지갑으로)
    await nft.write.mintMemory([multiSig.address, "https://metadata.url/1"]);
    
    const initialOwner = await nft.read.ownerOf([0n]);
    assert.strictEqual(
      initialOwner.toLowerCase(), 
      multiSig.address.toLowerCase(), 
      "NFT가 멀티시그 주소로 정상 민팅되어야 합니다."
    );

    // [STEP 2] 실행할 CallData 인코딩
    const nftArtifact = await hre.artifacts.readArtifact("ConnectreeNFT");
    const multiSigArtifact = await hre.artifacts.readArtifact("MultiSigAccount");

    const transferData = encodeFunctionData({
      abi: nftArtifact.abi,
      functionName: "transferFrom",
      args: [multiSig.address, receiver.account.address, 0n]
    });

    const executeData = encodeFunctionData({
      abi: multiSigArtifact.abi,
      functionName: "execute",
      args: [nft.address, 0n, transferData]
    });

    // [STEP 3] UserOperation 객체 생성
    const userOp = {
      sender: multiSig.address,
      nonce: await entryPoint.read.getNonce([multiSig.address, 0n]),
      initCode: "0x" as Hex,
      callData: executeData as Hex,
      callGasLimit: 500000n,
      verificationGasLimit: 500000n,
      preVerificationGas: 100000n,
      maxFeePerGas: parseGwei("10"),
      maxPriorityFeePerGas: parseGwei("1"),
      paymasterAndData: "0x" as Hex,
      signature: "0x" as Hex
    };

    const userOpHash = await entryPoint.read.getUserOpHash([userOp]);

    // [STEP 4] 멀티시그 서명 및 정렬 (컨트랙트 내부 signer > lastSigner 검증용)
    const signers = [owner1, owner2].sort((a, b) => 
      BigInt(a.account.address) < BigInt(b.account.address) ? -1 : 1
    );

    const sig1 = await signers[0].signMessage({ message: { raw: userOpHash } });
    const sig2 = await signers[1].signMessage({ message: { raw: userOpHash } });
    
    userOp.signature = concat([sig1, sig2]);

    // [STEP 5] EntryPoint 실행
    await entryPoint.write.handleOps([[userOp], owner1.account.address], { gas: 1500000n });

    // [STEP 6] 최종 결과 검증
    const finalOwner = await nft.read.ownerOf([0n]);
    assert.strictEqual(
      finalOwner.toLowerCase(), 
      receiver.account.address.toLowerCase(), 
      "NFT 소유권이 receiver에게 완전히 전송되어야 합니다."
    );
    
    console.log("      ✅ 멀티시그를 통한 NFT 전송 성공!");
  });
});