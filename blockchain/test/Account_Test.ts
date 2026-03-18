import { describe, it } from "node:test";
import assert from "node:assert";
import hre, { network } from "hardhat";
import { parseEther, getAddress, encodeFunctionData, concat, Hex, pad, toHex } from "viem";

describe("MultiSig 계정 및 페이마스터(AA) 통합 테스트", function () {
  
  async function deployFixture() {
    const { viem } = await network.connect();
    const publicClient = await viem.getPublicClient();
    const [deployer, owner1, owner2, owner3, receiver] = await viem.getWalletClients();

    // 1. EntryPoint 배포
    const entryPoint = await viem.deployContract("EntryPoint" as any);
    
    // 2. 팩토리 배포
    const factory = await viem.deployContract("AccountFactory", [entryPoint.address]);

    // 3. 테스트용 심플 페이마스터 배포
    const paymaster = await viem.deployContract("ServicePaymaster", [
      entryPoint.address
    ]);

    // 4. 페이마스터에 가스비 예치
    await paymaster.write.deposit({ value: parseEther("2") });

    return { viem, publicClient, deployer, owner1, owner2, owner3, receiver, entryPoint, factory, paymaster };
  }

  it("2/3 멀티시그 지갑 생성 및 페이마스터 가스 대납 테스트", async function () {
    const { viem, factory, entryPoint, paymaster, owner1, owner2, owner3, receiver, publicClient } = await deployFixture();
    
    const owners = [owner1.account.address, owner2.account.address, owner3.account.address].sort();
    const threshold = 2n;
    const salt = 101112n;

    // 1. 지갑 주소 예측 및 생성 (지갑 잔액 0 ETH)
    const predicted = await factory.read.getAddress([owners, threshold, salt]);
    await factory.write.createAccount([owners, threshold, salt]);
    
    const walletBalance = await publicClient.getBalance({ address: predicted });
    assert.strictEqual(walletBalance, 0n, "지갑에 돈이 없어야 합니다.");

    // 2. UserOperation 구성
    const callData = encodeFunctionData({
      abi: [{
        name: 'execute',
        type: 'function',
        inputs: [
          { name: 'dest', type: 'address' },
          { name: 'value', type: 'uint256' },
          { name: 'func', type: 'bytes' }
        ]
      }],
      args: [receiver.account.address, 0n, "0x"]
    });

    const userOp = {
      sender: predicted,
      nonce: await entryPoint.read.getNonce([predicted, 0n]),
      initCode: "0x" as Hex,
      callData: callData as Hex,
      callGasLimit: 200000n,
      verificationGasLimit: 300000n,
      preVerificationGas: 50000n,
      maxFeePerGas: parseEther("0.00000002"),
      maxPriorityFeePerGas: parseEther("0.000000001"),
      paymasterAndData: paymaster.address as Hex, // 데이터 없이 주소만 있어도 됨
      signature: "0x" as Hex
    };

    // 3. 지갑 소유자 서명 생성 (2/3)
    const userOpHash = await entryPoint.read.getUserOpHash([userOp]);
    const signers = [owner1, owner2, owner3].sort((a, b) => 
      a.account.address.toLowerCase().localeCompare(b.account.address.toLowerCase())
    );
    const sig1 = await signers[0].signMessage({ message: { raw: userOpHash } });
    const sig2 = await signers[1].signMessage({ message: { raw: userOpHash } });
    userOp.signature = concat([sig1, sig2]);

    // 4. 실행 전 상태 확인
    const paymasterDepositBefore = await entryPoint.read.balanceOf([paymaster.address]);

    // 5. EntryPoint를 통해 실행 (번들러 역할)
    await entryPoint.write.handleOps([[userOp], owner1.account.address], {
      gas: 1000000n
    });

    // 6. 결과 검증
    const paymasterDepositAfter = await entryPoint.read.balanceOf([paymaster.address]);
    assert.ok(paymasterDepositAfter < paymasterDepositBefore, "페이마스터 예치금이 줄어들어야 합니다.");
    
    console.log("      ✅ 페이마스터 가스 대납 흐름 검증 성공!");
  });
});
