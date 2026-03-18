import { describe, it, beforeEach } from "node:test";
import assert from "node:assert";
import hre, { network } from "hardhat";
import { keccak256, getAddress, type Hex } from "viem";
import { MerkleTree } from "merkletreejs";
import { Buffer } from "buffer";

describe("OffChainGatekeeper 테스트", function () {
    async function deployFixture() {
        const { viem } = await network.connect();
        const [owner, user1, user2, stranger] = await viem.getWalletClients();
        
        // 초기 데이터 설정
        const whitelist = [
            user1.account.address,
            user2.account.address
        ].map(addr => getAddress(addr));

        const leaves = whitelist.map(addr => Buffer.from(keccak256(addr as Hex).slice(2), 'hex'));
        const tree = new MerkleTree(leaves, (data: Buffer) => Buffer.from(keccak256(`0x${data.toString('hex')}` as Hex).slice(2), 'hex'), { sortPairs: true });
        const root = `0x${tree.getRoot().toString('hex')}` as Hex;
        const initialCid = "QmInitialCID123456789";

        const gatekeeper = await viem.deployContract("OffChainGatekeeper", [root, initialCid]);

        return { owner, user1, user2, stranger, gatekeeper, tree, initialCid, root };
    }

    it("허가된 사용자가 올바른 증명을 제출하면 마스터 CID를 획득한다", async function () {
        const { user1, gatekeeper, tree, initialCid } = await deployFixture();
        
        const leaf = keccak256(user1.account.address);
        const proof = tree.getHexProof(Buffer.from(leaf.slice(2), 'hex')) as Hex[];

        const resultCid = await gatekeeper.read.verifyAndGetMasterCid([proof], {
            account: user1.account.address
        });

        assert.strictEqual(resultCid, initialCid, "CID가 일치해야 합니다.");
    });

    it("허가되지 않은 사용자가 증명을 제출하면 실패한다", async function () {
        const { stranger, gatekeeper, tree } = await deployFixture();
        
        // stranger는 화이트리스트에 없지만, 자신의 주소로 리프를 만들어 증명을 생성하려고 시도 (당연히 실패해야 함)
        const leaf = keccak256(stranger.account.address);
        const proof = tree.getHexProof(Buffer.from(leaf.slice(2), 'hex')) as Hex[];

        try {
            await gatekeeper.read.verifyAndGetMasterCid([proof], {
                account: stranger.account.address
            });
            assert.fail("허가되지 않은 사용자는 접근이 거부되어야 합니다.");
        } catch (error: any) {
            assert.ok(error.message.includes("Gatekeeper: Access denied. Invalid proof."), "에러 메시지가 올바르지 않습니다.");
        }
    });

    it("소유자는 메타데이터(루트, CID)를 업데이트할 수 있다", async function () {
        const { owner, gatekeeper, stranger } = await deployFixture();
        
        const newRoot = keccak256("0x1234") as Hex;
        const newCid = "QmNewCID987654321";

        await gatekeeper.write.updateMetadata([newRoot, newCid], {
            account: owner.account.address
        });

        assert.strictEqual(await gatekeeper.read.merkleRoot(), newRoot);
        assert.strictEqual(await gatekeeper.read.masterCid(), newCid);
    });

    it("소유자가 아닌 사용자는 메타데이터를 업데이트할 수 없다", async function () {
        const { stranger, gatekeeper } = await deployFixture();
        
        const newRoot = keccak256("0x1234") as Hex;
        const newCid = "QmNewCID987654321";

        try {
            await gatekeeper.write.updateMetadata([newRoot, newCid], {
                account: stranger.account.address
            });
            assert.fail("소유자가 아닌 사용자는 업데이트할 수 없어야 합니다.");
        } catch (error: any) {
            // Ownable error usually contains "Ownable: caller is not the owner"
            assert.ok(error.message.includes("Ownable"), "Ownable 관련 에러여야 합니다.");
        }
    });

    it("업데이트된 루트로 새로운 사용자가 검증에 성공한다", async function () {
        const { owner, gatekeeper, stranger } = await deployFixture();
        
        // stranger를 포함하는 새로운 트리 생성
        const newWhitelist = [stranger.account.address].map(addr => getAddress(addr));
        const leaves = newWhitelist.map(addr => Buffer.from(keccak256(addr as Hex).slice(2), 'hex'));
        const tree = new MerkleTree(leaves, (data: Buffer) => Buffer.from(keccak256(`0x${data.toString('hex')}` as Hex).slice(2), 'hex'), { sortPairs: true });
        const newRoot = `0x${tree.getRoot().toString('hex')}` as Hex;
        const newCid = "QmUpdateSuccess";

        await gatekeeper.write.updateMetadata([newRoot, newCid], {
            account: owner.account.address
        });

        const leaf = keccak256(stranger.account.address);
        const proof = tree.getHexProof(Buffer.from(leaf.slice(2), 'hex')) as Hex[];

        const resultCid = await gatekeeper.read.verifyAndGetMasterCid([proof], {
            account: stranger.account.address
        });

        assert.strictEqual(resultCid, newCid, "업데이트된 CID를 가져와야 합니다.");
    });
});
