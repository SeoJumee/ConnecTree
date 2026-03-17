import { describe, it } from "node:test";
import assert from "node:assert";
import hre, { network } from "hardhat";
import { parseEther, getAddress } from "viem";

describe("Connectree 지갑 테스트", function () {
  
  async function deployConnectreeFixture() {
    const { viem } = await network.connect();

    // 1. 하드햇에서 전체 경로를 다 가져옵니다.
    const allArtifacts = await hre.artifacts.getAllFullyQualifiedNames();
    
    // 2. 결과를 담을 빈 변수를 만들고 for문으로 직접 찾습니다.
    let entryPointFQN = "";
    for (const name of allArtifacts) {
      if (name.endsWith(":EntryPoint")) {
        entryPointFQN = name;
        break; // 찾으면 바로 반복문 종료
      }
    }

    if (!entryPointFQN) {
      throw new Error("EntryPoint 아티팩트를 찾을 수 없습니다! contracts/ 폴더 안의 컨트랙트 파일 최상단에 import가 있는지 확인하세요.");
    }

    console.log("\n🔍 찾은 EntryPoint 진짜 경로:", entryPointFQN); // 터미널에서 확인용

    const publicClient = await viem.getPublicClient();
    const [deployer, userEoa, receiver] = await viem.getWalletClients();

    // 3. 찾은 진짜 FQN으로 안전하게 배포합니다.
    const entryPoint = await viem.deployContract(entryPointFQN as any);
    
    // 4. 팩토리 배포
    const factory = await viem.deployContract("Factory", [
      entryPoint.address,
    ]);

    return { viem, publicClient, deployer, userEoa, receiver, entryPoint, factory };
  }

  it("지갑 배포 및 송금 테스트", async function () {
    const { viem, factory, userEoa, receiver, publicClient } = await deployConnectreeFixture();
    const salt = 123n;
    
    // 1. 주소 예측 (TypeScript 에러를 막기 위해 명시적으로 타입 캐스팅)
    const rawAddress = await factory.read.getAddress([userEoa.account.address, salt]);
    const predicted = getAddress(rawAddress as string) as `0x${string}`;
    
    // 2. 계정(지갑) 생성
    await factory.write.createAccount([userEoa.account.address, salt]);

    // 3. 생성된 지갑에 이더 충전
    await userEoa.sendTransaction({ to: predicted, value: parseEther("1") });

    // 4. 지갑 객체 연결
    const account = await viem.getContractAt("MultiSigAccount", predicted);

    // 5. 실행 전 수신자 잔액 확인
    const initialBalance = await publicClient.getBalance({ address: receiver.account.address });

    // 6. 생성한 지갑을 통해 송금 실행
    await account.write.execute([receiver.account.address, parseEther("0.1"), "0x"], {
      account: userEoa.account
    });
    
    // 7. 결과 검증
    const finalBalance = await publicClient.getBalance({ address: receiver.account.address });
    assert.strictEqual(finalBalance - initialBalance, parseEther("0.1"));
    
    console.log("      ✅ 테스트 성공!");
  });
});