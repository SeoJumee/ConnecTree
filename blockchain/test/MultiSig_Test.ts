import { describe, it } from "node:test";
import assert from "node:assert";
import hre from "hardhat";
import { encodeFunctionData, parseGwei, parseEther, concat, Hex } from "viem";

describe("AccountFactory 및 MultiSigAccount 테스트 (Viem)", function () {
  
  // 상태 초기화 픽스처
  async function deployFixture() {
    const { viem } = await hre.network.connect();
    const publicClient = await viem.getPublicClient();
    const walletClients = await viem.getWalletClients();
    
    // 테스트용 계정 세팅
    const owner1 = walletClients[0];
    const owner2 = walletClients[1];
    const newOwner = walletClients[2]; // 새로 추가할 멤버
    const receiver = walletClients[3]; // 단순 송금 받을 계정

    // 1. EntryPoint 배포
    const entryPoint = await viem.deployContract("EntryPoint" as any);
    
    // 2. AccountFactory 배포 (EntryPoint 주소 주입)
    const factory = await viem.deployContract("AccountFactory" as any, [
      entryPoint.address
    ]);

    return { viem, publicClient, owner1, owner2, newOwner, receiver, entryPoint, factory };
  }

  it("1. Factory로 멀티시그 지갑을 생성하고, 예측된 주소와 일치해야 한다", async function () {
    const { viem, owner1, owner2, factory } = await deployFixture();

    const salt = 123n; // 지갑 주소 생성을 위한 임의의 salt 값
    const owners = [owner1.account.address, owner2.account.address];
    const threshold = 2n;

    // [STEP 1] 배포될 주소 미리 예측 (getAddress)
    const predictedAddress = await factory.read.getAddress([owners, threshold, salt]);

    // [STEP 2] 실제 팩토리를 통해 계정 생성 (createAccount)
    await factory.write.createAccount([owners, threshold, salt]);

    // [STEP 3] 예측된 주소에 MultiSigAccount 컨트랙트 객체 연결
    const multiSig = await viem.getContractAt("MultiSigAccount", predictedAddress);

    // [STEP 4] 초기화 상태 검증
    const checkThreshold = await multiSig.read.threshold();
    const isOwner1 = await multiSig.read.isOwner([owner1.account.address]);
    
    assert.strictEqual(checkThreshold, threshold, "Threshold가 2로 설정되어야 합니다.");
    assert.strictEqual(isOwner1, true, "owner1이 지갑의 소유자로 등록되어야 합니다.");
    
    console.log(`      ✅ 멀티시그 지갑 배포 성공! 주소: ${predictedAddress}`);
  });

  it("2. 멀티시그 서명을 통해 새로운 멤버(addOwner)를 추가할 수 있어야 한다", async function () {
    const { viem, publicClient, owner1, owner2, newOwner, entryPoint, factory } = await deployFixture();

    // 지갑 세팅 (Test 1과 동일한 과정)
    const salt = 999n;
    const owners = [owner1.account.address, owner2.account.address];
    const predictedAddress = await factory.read.getAddress([owners, 2n, salt]);
    await factory.write.createAccount([owners, 2n, salt]);
    const multiSig = await viem.getContractAt("MultiSigAccount", predictedAddress);

    // 가스비 강제 주입 (UserOp 실행을 위한 가스비)
    await owner1.sendTransaction({
      to: multiSig.address,
      value: parseEther("1.0")
    });

    // [STEP 1] 내부에서 실행할 addOwner CallData 인코딩
    const multiSigArtifact = await hre.artifacts.readArtifact("MultiSigAccount");
    
    // 1-1. 지갑 스스로에게 내릴 명령: "newOwner를 추가해라"
    const addOwnerData = encodeFunctionData({
      abi: multiSigArtifact.abi,
      functionName: "addOwner",
      args: [newOwner.account.address]
    });

    // 1-2. EntryPoint가 호출할 execute 함수에 위 명령을 포장
    // dest가 자기 자신(multiSig.address)이 되어야 onlyAccount를 통과함
    const executeData = encodeFunctionData({
      abi: multiSigArtifact.abi,
      functionName: "execute",
      args: [multiSig.address, 0n, addOwnerData]
    });

    // [STEP 2] UserOperation 객체 생성
    const userOp = {
      sender: multiSig.address,
      nonce: await entryPoint.read.getNonce([multiSig.address, 0n]),
      initCode: "0x" as Hex, // 이미 배포했으므로 0x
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

    // [STEP 3] 멀티시그 서명 및 정렬 (owner1, owner2 모두 서명)
    const signers = [owner1, owner2].sort((a, b) => 
      BigInt(a.account.address) < BigInt(b.account.address) ? -1 : 1
    );

    const sig1 = await signers[0].signMessage({ message: { raw: userOpHash } });
    const sig2 = await signers[1].signMessage({ message: { raw: userOpHash } });
    
    userOp.signature = concat([sig1, sig2]);

    // [STEP 4] EntryPoint 실행
    await entryPoint.write.handleOps([[userOp], owner1.account.address], { gas: 2000000n });

    // [STEP 5] 최종 결과 검증
    const isNewOwnerAdded = await multiSig.read.isOwner([newOwner.account.address]);
    assert.strictEqual(
      isNewOwnerAdded, 
      true, 
      "newOwner가 성공적으로 멀티시그 멤버로 추가되어야 합니다."
    );
    
    console.log("      ✅ 멀티시그 자체 상태 변경(addOwner) 성공!");
  });
});