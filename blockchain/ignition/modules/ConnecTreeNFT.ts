import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ConnecTreeNFTModule", (m) => {
  const nft = m.contract("ConnecTreeNFT");
  return { nft };
});
