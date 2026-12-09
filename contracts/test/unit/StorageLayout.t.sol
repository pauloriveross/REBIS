// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {WebIntegrityRegistry} from "../../src/WebIntegrityRegistry.sol";

contract WebIntegrityRegistryStorageLayoutTest is Test {
    WebIntegrityRegistry private registry;

    address private admin;
    address private deployer;
    address private nextAdmin;

    bytes32 private id;

    string private constant DOMAIN = "layout.rebis.xyz";
    bytes32 private constant HASH_0 = keccak256("release-0");
    bytes32 private constant HASH_1 = keccak256("release-1");

    // Storage variable order in WebIntegrityRegistry:
    // slot 0: _projects mapping
    // slot 1: _releases mapping
    uint256 private constant PROJECT_MAPPING_SLOT = 0;
    uint256 private constant RELEASES_MAPPING_SLOT = 1;

    function setUp() public {
        admin = makeAddr("layoutAdmin");
        deployer = makeAddr("layoutDeployer");
        nextAdmin = makeAddr("layoutNextAdmin");

        vm.warp(1_700_000_000);
        registry = new WebIntegrityRegistry();

        id = keccak256(abi.encode(DOMAIN, admin));

        vm.prank(admin);
        registry.registerProject(DOMAIN, deployer, true);
    }

    function testProjectPacksIntoThreeSlots() public {
        uint256 base = _projectBase();

        // No releases yet: only admin in slot 0, deployer + flag in slot 1.
        assertEq(uint256(vm.load(address(registry), bytes32(base))), uint256(uint160(admin)));
        assertEq(
            uint256(vm.load(address(registry), bytes32(base + 1))),
            uint256(uint160(deployer)) | (uint256(1) << 160)
        );
        assertEq(uint256(vm.load(address(registry), bytes32(base + 2))), 0);

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        vm.prank(admin);
        registry.anchorRelease(id, HASH_0, "v1");

        uint256 packedProject = uint256(uint160(admin))
            | (uint256(1) << 160) // releaseCount
            | (uint256(1) << 192) // latest
            | (uint256(1) << 224); // latestConfirmed

        assertEq(uint256(vm.load(address(registry), bytes32(base))), packedProject);
        assertEq(
            uint256(vm.load(address(registry), bytes32(base + 1))),
            uint256(uint160(deployer)) | (uint256(1) << 160)
        );
        assertEq(
            uint256(vm.load(address(registry), bytes32(base + 2))),
            uint256(uint160(nextAdmin))
        );

        // Every Project field is now non-zero. A fourth slot means the layout grew.
        assertEq(uint256(vm.load(address(registry), bytes32(base + 3))), 0, "project uses a fourth slot");
    }

    function testReleasePacksIntoTwoSlots() public {
        vm.prank(deployer);
        registry.anchorRelease(id, HASH_0, "v1");

        vm.warp(1_700_000_100);

        vm.prank(admin);
        registry.anchorRelease(id, HASH_1, "v2");

        uint256 arraySlot = _releaseArraySlot();
        assertEq(uint256(vm.load(address(registry), bytes32(arraySlot))), 2);

        uint256 elements = uint256(keccak256(abi.encode(arraySlot)));

        // Release 0 occupies slots 0 and 1.
        assertEq(uint256(vm.load(address(registry), bytes32(elements))), uint256(HASH_0));
        assertEq(
            uint256(vm.load(address(registry), bytes32(elements + 1))),
            uint256(uint64(1_700_000_000))
        );

        // Release 1 starts at slot 2, proving Release is exactly two slots wide.
        assertEq(uint256(vm.load(address(registry), bytes32(elements + 2))), uint256(HASH_1));
        assertEq(
            uint256(vm.load(address(registry), bytes32(elements + 3))),
            uint256(uint64(1_700_000_100)) | (uint256(1) << 72)
        );

        // Confirmed flag lives at byte 9 of the second slot.
        vm.prank(admin);
        registry.confirmRelease(id, 0);

        assertEq(
            uint256(vm.load(address(registry), bytes32(elements + 1))),
            uint256(uint64(1_700_000_000)) | (uint256(1) << 72)
        );

        // Revoked flag lives at byte 8, confirmed at byte 9.
        vm.prank(admin);
        registry.revokeRange(id, 0, 1);

        assertEq(
            uint256(vm.load(address(registry), bytes32(elements + 1))),
            uint256(uint64(1_700_000_000)) | (uint256(1) << 64) | (uint256(1) << 72)
        );
        assertEq(
            uint256(vm.load(address(registry), bytes32(elements + 3))),
            uint256(uint64(1_700_000_100)) | (uint256(1) << 64) | (uint256(1) << 72)
        );

        // Both releases revoked: pointers return to zero, releaseCount stays 2.
        uint256 projectSlot = uint256(vm.load(address(registry), bytes32(_projectBase())));
        assertEq(projectSlot, uint256(uint160(admin)) | (uint256(2) << 160));
    }

    function _projectBase() private view returns (uint256) {
        return uint256(keccak256(abi.encode(id, PROJECT_MAPPING_SLOT)));
    }

    function _releaseArraySlot() private view returns (uint256) {
        return uint256(keccak256(abi.encode(id, RELEASES_MAPPING_SLOT)));
    }
}