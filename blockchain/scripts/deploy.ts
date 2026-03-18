import { parseEther } from "viem";
import hre, { network } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  const { viem } = await network.connect();
  const [deployer] = await viem.getWalletClients();
  
  console.log(`\n🚀 [Hardhat 3] 공짜 배포 시도 시작!`);
  console.log(`📍 배포자 주소: ${deployer.account.address}`);

  const ssfTokenAddress = process.env.SSF_TOKEN_ADDRESS as `0x${string}`;
  const STANDARD_ENTRYPOINT_V06 = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
  let entryPointAddress: `0x${string}`;

  // 가스 설정을 0으로 강제 고정
  const zeroGas = {
    gasPrice: 0n, 
  };

  // 1. EntryPoint 배포 시도
  console.log("1. EntryPoint 배포 시도 (가스비 0)...");
  try {
    const entryPoint = await viem.deployContract("EntryPoint" as any, [], zeroGas);
    entryPointAddress = entryPoint.address;
    console.log(`✅ EntryPoint 배포 성공: ${entryPointAddress}`);
  } catch (e) {
    console.log("⚠️ EntryPoint 직접 배포 실패 (이미 있거나 권한 부족). 표준 주소 사용 시도...");
    entryPointAddress = STANDARD_ENTRYPOINT_V06;
  }

  // 2. AccountFactory 배포
  console.log("2. AccountFactory 배포 시도 (가스비 0)...");
  const factory = await viem.deployContract("AccountFactory", [entryPointAddress], zeroGas);
  console.log(`✅ AccountFactory 배포 성공: ${factory.address}`);

  // 3. ServicePaymaster 배포
  console.log("3. ServicePaymaster 배포 시도 (가스비 0)...");
  const paymaster = await viem.deployContract("ServicePaymaster", [
    entryPointAddress,
    ssfTokenAddress
  ], zeroGas);
  console.log(`✅ ServicePaymaster 배포 성공: ${paymaster.address}`);

  // 4. 가스비 예치 (페이마스터 운영용)
  // 이건 0원 배포가 되더라도 나중에 사용자 대납을 위해선 결국 돈이 필요하지만, 일단 배포만 시도합니다.
  console.log("4. 페이마스터 예치금 설정 시도 (가스비 0)...");
  try {
    const tx = await paymaster.write.deposit({ value: 0n, ...zeroGas });
    console.log("✅ 예치 로직 통과 (0원)");
  } catch (e) {
    console.log("⚠️ 예치 실패 (무시하고 진행)");
  }

  console.log("\n--- 배포 결과 ---");
  console.log(`Factory: ${factory.address}`);
  console.log(`Paymaster: ${paymaster.address}`);
  console.log("------------------\n");
}

main().catch((error) => {
  console.error("\n❌ 결국 실패:");
  console.error(error.message);
  process.exit(1);
});
