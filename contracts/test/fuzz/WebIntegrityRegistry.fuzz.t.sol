// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {WebIntegrityRegistry} from "../../src/WebIntegrityRegistry.sol";

/// @dev Fuzz properties that do not need a stateful handler.
contract WebIntegrityRegistryFuzzTest is Test {
    WebIntegrityRegistry private registryA;
    WebIntegrityRegistry private registryB;

    address private admin;
    address private deployer;
    address private nextAdmin;

    string private constant DOMAIN = "fuzz.rebis.xyz";

    bytes32 private id;

    function setUp() public {
        admin = makeAddr("fuzzAdmin");
        deployer = makeAddr("fuzzDeployer");
        nextAdmin = makeAddr("fuzzNextAdmin");

        registryA = new WebIntegrityRegistry();
        registryB = new WebIntegrityRegistry();

        id = keccak256(abi.encode(DOMAIN, admin));

        vm.startPrank(admin);
        registryA.registerProject(DOMAIN, deployer, true);
        registryB.registerProject(DOMAIN, deployer, true);
        vm.stopPrank();
    }

    // -------------------------------------------------------------------------
    // Anchoring
    // -------------------------------------------------------------------------

    function testFuzzAnchorAdvancesLatest(bytes32 manifestHash, uint256 rawVersionLength) public {
        manifestHash = manifestHash == bytes32(0) ? bytes32(uint256(1)) : manifestHash;
        string memory version = _stringOfLength(bound(rawVersionLength, 0, 64), 0x76);

        vm.prank(admin);
        registryA.anchorRelease(id, manifestHash, version);

        WebIntegrityRegistry.ProjectView memory project = registryA.getProject(id);
        assertEq(uint256(project.releaseCount), 1);
        assertEq(uint256(project.latest), 1);
        assertEq(uint256(project.latestConfirmed), 1);

        (uint32 index, WebIntegrityRegistry.Release memory release) = registryA.getLatest(id);
        assertEq(uint256(index), 0);
        assertEq(release.manifestHash, manifestHash);
    }

    // -------------------------------------------------------------------------
    // Confirmation
    // -------------------------------------------------------------------------

    function testFuzzConfirmNeverLowersLatestConfirmed(uint256 rawCount, uint256 rawIndex) public {
        // forge-lint: disable-next-line(unsafe-typecast)
        uint32 count = uint32(bound(rawCount, 1, 12));

        for (uint32 i = 0; i < count; ++i) {
            vm.prank(deployer);
            registryA.anchorRelease(id, keccak256(abi.encode("release", i)), "v");
        }

        // Every deployer release is unconfirmed because requireConfirmation is on.
        uint32 pointer = registryA.getProject(id).latestConfirmed;
        // forge-lint: disable-next-line(unsafe-typecast)
        uint32 index = uint32(bound(rawIndex, 0, count - 1));

        vm.prank(admin);
        registryA.confirmRelease(id, index);

        uint32 newPointer = registryA.getProject(id).latestConfirmed;
        assertGe(uint256(newPointer), uint256(pointer));
        assertGe(uint256(newPointer), uint256(index) + 1);
        assertLe(uint256(newPointer), uint256(count));
    }

    // -------------------------------------------------------------------------
    // Access control
    // -------------------------------------------------------------------------

    function testFuzzDeployerCannotMutateAdmin(address newAdmin, uint32 index, uint32 to) public {
        vm.prank(admin);
        registryA.anchorRelease(id, keccak256("r0"), "v");

        vm.prank(admin);
        registryA.proposeAdmin(id, nextAdmin);

        vm.startPrank(deployer);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.setDeployer(id, newAdmin);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.setRequireConfirmation(id, false);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.proposeAdmin(id, newAdmin);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.acceptAdmin(id);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.confirmRelease(id, index);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.revokeRelease(id, index);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        registryA.revokeRange(id, 0, to);

        vm.stopPrank();

        WebIntegrityRegistry.ProjectView memory project = registryA.getProject(id);
        assertEq(project.admin, admin);
        assertEq(project.pendingAdmin, nextAdmin);
        assertEq(project.deployer, deployer);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    function _seedReleases(WebIntegrityRegistry registry, uint32 count, uint256 seed) private {
        for (uint32 i = 0; i < count; ++i) {
            bytes32 manifestHash = keccak256(abi.encode(seed, i));
            if (manifestHash == bytes32(0)) {
                manifestHash = bytes32(uint256(1));
            }

            bool asAdmin = ((seed >> i) & 1) == 0;

            if (asAdmin) {
                vm.prank(admin);
                registry.anchorRelease(id, manifestHash, "v");
            } else {
                vm.prank(deployer);
                registry.anchorRelease(id, manifestHash, "v");
            }
        }
    }

    function _preRevoke(WebIntegrityRegistry registry, uint32 count, uint256 seed) private {
        for (uint32 i = 0; i < count; ++i) {
            if (((seed >> i) & 1) == 1) {
                vm.prank(admin);
                registry.revokeRelease(id, i);
            }
        }
    }

    function _assertSameState(WebIntegrityRegistry a, WebIntegrityRegistry b) private {
        WebIntegrityRegistry.ProjectView memory pa = a.getProject(id);
        WebIntegrityRegistry.ProjectView memory pb = b.getProject(id);

        assertEq(pa.admin, pb.admin);
        assertEq(pa.deployer, pb.deployer);
        assertEq(pa.pendingAdmin, pb.pendingAdmin);
        assertEq(pa.requireConfirmation, pb.requireConfirmation);
        assertEq(uint256(pa.releaseCount), uint256(pb.releaseCount));
        assertEq(uint256(pa.latest), uint256(pb.latest));
        assertEq(uint256(pa.latestConfirmed), uint256(pb.latestConfirmed));

        for (uint32 i = 0; i < pa.releaseCount; ++i) {
            WebIntegrityRegistry.Release memory ra = a.getRelease(id, i);
            WebIntegrityRegistry.Release memory rb = b.getRelease(id, i);

            assertEq(ra.manifestHash, rb.manifestHash);
            assertEq(uint256(ra.timestamp), uint256(rb.timestamp));
            assertEq(ra.revoked, rb.revoked);
            assertEq(ra.confirmed, rb.confirmed);
        }
    }

    function _stringOfLength(uint256 length, bytes1 char) private pure returns (string memory) {
        bytes memory out = new bytes(length);
        for (uint256 i = 0; i < length; ++i) {
            out[i] = char;
        }
        return string(out);
    }
}
