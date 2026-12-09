// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {WebIntegrityRegistry} from "../../src/WebIntegrityRegistry.sol";

contract WebIntegrityRegistryTest is Test {
    WebIntegrityRegistry private registry;

    address private admin;
    address private deployer;
    address private nextAdmin;
    address private stranger;

    string private constant DOMAIN = "demo.rebis.xyz";
    bytes32 private constant MANIFEST_HASH = keccak256("manifest-v1");

    event ProjectRegistered(
        bytes32 indexed id,
        address indexed admin,
        string domain,
        address deployer,
        bool requireConfirmation
    );

    event ReleaseAnchored(
        bytes32 indexed id,
        uint32 indexed index,
        bytes32 manifestHash,
        string version,
        bool confirmed
    );

    function setUp() public {
        admin = makeAddr("admin");
        deployer = makeAddr("deployer");
        nextAdmin = makeAddr("nextAdmin");
        stranger = makeAddr("stranger");

        vm.warp(1_700_000_000);
        registry = new WebIntegrityRegistry();
    }

    // -------------------------------------------------------------------------
    // Registration
    // -------------------------------------------------------------------------

    function testRegisterProject() public {
        bytes32 id = _deriveId(DOMAIN, admin);

        vm.expectEmit(true, true, false, true, address(registry));
        emit ProjectRegistered(id, admin, DOMAIN, deployer, false);

        vm.prank(admin);
        registry.registerProject(DOMAIN, deployer, false);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(project.admin, admin);
        assertEq(project.deployer, deployer);
        assertEq(project.pendingAdmin, address(0));
        assertFalse(project.requireConfirmation);
        assertEq(uint256(project.releaseCount), 0);
        assertEq(uint256(project.latest), 0);
        assertEq(uint256(project.latestConfirmed), 0);
    }

    function testRegisterProjectRejectsDuplicate() public {
        _register(admin, DOMAIN, deployer, false);

        vm.expectRevert(WebIntegrityRegistry.ProjectExists.selector);
        vm.prank(admin);
        registry.registerProject(DOMAIN, deployer, false);
    }

     function testRegisterProjectRejectsUppercaseDomain() public {
        vm.expectRevert(WebIntegrityRegistry.InvalidDomain.selector);
        registry.registerProject("Demo.rebis.xyz", deployer, false);
    }

    function testRegisterProjectRejectsTrailingDot() public {
        vm.expectRevert(WebIntegrityRegistry.InvalidDomain.selector);
        registry.registerProject("demo.rebis.xyz.", deployer, false);
    }

    function testRegisterProjectRejectsEmptyDomain() public {
        vm.expectRevert(WebIntegrityRegistry.InvalidDomain.selector);
        registry.registerProject("", deployer, false);
    }

    function testRegisterProjectRejectsTooLongDomain() public {
        string memory domain = _stringOfLength(254, 0x61);

        vm.expectRevert(WebIntegrityRegistry.InvalidDomain.selector);
        registry.registerProject(domain, deployer, false);
    }

    function testRegisterProjectAcceptsMaxLengthDomain() public {
        string memory domain = _stringOfLength(253, 0x61);

        registry.registerProject(domain, deployer, false);

        bytes32 id = _deriveId(domain, address(this));
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(project.admin, address(this));
    }
    // -------------------------------------------------------------------------
    // Anchoring
    // -------------------------------------------------------------------------

    function testAdminAnchorIsConfirmed() public {
        bytes32 id = _registerDefault();

        vm.expectEmit(true, true, false, true, address(registry));
        emit ReleaseAnchored(id, 0, MANIFEST_HASH, "v1", true);

        _anchor(id, MANIFEST_HASH, "v1");

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.releaseCount), 1);
        assertEq(uint256(project.latest), 1);
        assertEq(uint256(project.latestConfirmed), 1);

        (uint32 index, WebIntegrityRegistry.Release memory release) = registry.getLatest(id);

        assertEq(uint256(index), 0);
        assertEq(release.manifestHash, MANIFEST_HASH);
        assertEq(uint256(release.timestamp), block.timestamp);
        assertFalse(release.revoked);
        assertTrue(release.confirmed);
    }

    function testDeployerAnchorWithoutConfirmationIsConfirmed() public {
        bytes32 id = _register(admin, DOMAIN, deployer, false);

        _anchorAs(deployer, id, MANIFEST_HASH, "v1");

        (uint32 index, WebIntegrityRegistry.Release memory release) = registry.getLatest(id);

        assertEq(uint256(index), 0);
        assertTrue(release.confirmed);
        assertEq(uint256(registry.getProject(id).latestConfirmed), 1);
    }

    function testDeployerAnchorWithConfirmationIsPending() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, MANIFEST_HASH, "v1");

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 1);
        assertEq(uint256(project.latestConfirmed), 0);

        (uint32 index, WebIntegrityRegistry.Release memory release) = registry.getLatest(id);

        assertEq(uint256(index), 0);
        assertFalse(release.confirmed);

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatestConfirmed(id);

        vm.prank(admin);
        registry.confirmRelease(id, 0);

        project = registry.getProject(id);
        release = registry.getRelease(id, 0);

        assertEq(uint256(project.latestConfirmed), 1);
        assertTrue(release.confirmed);
    }

    function testAnchorReleaseRejectsUnauthorized() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(stranger);
        registry.anchorRelease(id, MANIFEST_HASH, "v1");
    }

    function testAnchorReleaseRejectsZeroHash() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.ZeroHash.selector);
        vm.prank(admin);
        registry.anchorRelease(id, bytes32(0), "v1");
    }

    function testAnchorReleaseRejectsTooLongVersion() public {
        bytes32 id = _registerDefault();
        string memory version = _stringOfLength(65, 0x76);

        vm.expectRevert(WebIntegrityRegistry.InvalidVersion.selector);
        vm.prank(admin);
        registry.anchorRelease(id, MANIFEST_HASH, version);
    }

    function testAnchorReleaseAllowsEmptyVersion() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "");

        assertEq(uint256(registry.getProject(id).releaseCount), 1);
    }

    function testAnchorReleaseAllowsSameHashTwice() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");
        _anchor(id, MANIFEST_HASH, "v2");

        WebIntegrityRegistry.Release memory first = registry.getRelease(id, 0);
        WebIntegrityRegistry.Release memory second = registry.getRelease(id, 1);

        assertEq(first.manifestHash, second.manifestHash);
        assertEq(uint256(registry.getProject(id).releaseCount), 2);
    }

    function testDisabledDeployerCannotAnchor() public {
        bytes32 id = _register(admin, DOMAIN, deployer, false);

        vm.prank(admin);
        registry.setDeployer(id, address(0));

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(deployer);
        registry.anchorRelease(id, MANIFEST_HASH, "v1");
    }

    // -------------------------------------------------------------------------
    // Project administration
    // -------------------------------------------------------------------------

    function testOnlyAdminCanSetDeployer() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(deployer);
        registry.setDeployer(id, stranger);

        vm.prank(admin);
        registry.setDeployer(id, stranger);

        assertEq(registry.getProject(id).deployer, stranger);
    }

    function testOnlyAdminCanSetRequireConfirmation() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(deployer);
        registry.setRequireConfirmation(id, true);

        vm.prank(admin);
        registry.setRequireConfirmation(id, true);

        assertTrue(registry.getProject(id).requireConfirmation);
    }

    function testConfirmationModeOnlyAffectsFutureReleases() public {
        bytes32 id = _register(admin, DOMAIN, deployer, false);

        _anchorAs(deployer, id, keccak256("r0"), "v0");
        assertTrue(registry.getRelease(id, 0).confirmed);

        vm.prank(admin);
        registry.setRequireConfirmation(id, true);

        assertTrue(registry.getRelease(id, 0).confirmed);

        _anchorAs(deployer, id, keccak256("r1"), "v1");

        assertFalse(registry.getRelease(id, 1).confirmed);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 2);
        assertEq(uint256(project.latestConfirmed), 1);
    }

    function testProposeAndAcceptAdmin() public {
        bytes32 id = _registerDefault();

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        assertEq(registry.getProject(id).pendingAdmin, nextAdmin);

        vm.prank(nextAdmin);
        registry.acceptAdmin(id);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(project.admin, nextAdmin);
        assertEq(project.pendingAdmin, address(0));
    }

    function testAcceptAdminRequiresPendingAdmin() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.NoPendingAdmin.selector);
        vm.prank(nextAdmin);
        registry.acceptAdmin(id);

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(stranger);
        registry.acceptAdmin(id);
    }

    function testProposeAdminZeroCancels() public {
        bytes32 id = _registerDefault();

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        vm.prank(admin);
        registry.proposeAdmin(id, address(0));

        assertEq(registry.getProject(id).pendingAdmin, address(0));

        vm.expectRevert(WebIntegrityRegistry.NoPendingAdmin.selector);
        vm.prank(nextAdmin);
        registry.acceptAdmin(id);
    }

    function testNewProposalReplacesPrevious() public {
        bytes32 id = _registerDefault();

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        vm.prank(admin);
        registry.proposeAdmin(id, stranger);

        assertEq(registry.getProject(id).pendingAdmin, stranger);
    }

    function testProjectIdUsesOriginalAdminAndSurvivesRotation() public {
        bytes32 id = _register(admin, DOMAIN, deployer, false);

        assertEq(id, _deriveId(DOMAIN, admin));
        assertTrue(_deriveId(DOMAIN, admin) != _deriveId(DOMAIN, nextAdmin));

        vm.prank(admin);
        registry.proposeAdmin(id, nextAdmin);

        vm.prank(nextAdmin);
        registry.acceptAdmin(id);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(project.admin, nextAdmin);
        assertEq(project.pendingAdmin, address(0));

        vm.expectRevert(WebIntegrityRegistry.ProjectNotFound.selector);
        registry.getProject(_deriveId(DOMAIN, nextAdmin));
    }

    // -------------------------------------------------------------------------
    // Confirmation
    // -------------------------------------------------------------------------

    function testConfirmReleaseUpdatesLatestConfirmed() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, keccak256("r0"), "v0");
        _anchorAs(deployer, id, keccak256("r1"), "v1");
        _anchorAs(deployer, id, keccak256("r2"), "v2");

        assertEq(uint256(registry.getProject(id).latestConfirmed), 0);

        vm.prank(admin);
        registry.confirmRelease(id, 1);
        assertEq(uint256(registry.getProject(id).latestConfirmed), 2);

        vm.prank(admin);
        registry.confirmRelease(id, 0);
        assertEq(uint256(registry.getProject(id).latestConfirmed), 2);

        vm.prank(admin);
        registry.confirmRelease(id, 2);
        assertEq(uint256(registry.getProject(id).latestConfirmed), 3);
    }

    function testConfirmReleaseRejectsAlreadyConfirmed() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");

        vm.expectRevert(WebIntegrityRegistry.AlreadyConfirmed.selector);
        vm.prank(admin);
        registry.confirmRelease(id, 0);
    }

    function testConfirmReleaseRejectsRevoked() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");

        vm.prank(admin);
        registry.revokeRelease(id, 0);

        vm.expectRevert(WebIntegrityRegistry.ReleaseRevokedError.selector);
        vm.prank(admin);
        registry.confirmRelease(id, 0);
    }

    function testConfirmReleaseRejectsOutOfRange() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.IndexOutOfRange.selector);
        vm.prank(admin);
        registry.confirmRelease(id, 0);
    }

    function testOnlyAdminCanConfirm() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, MANIFEST_HASH, "v1");

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(deployer);
        registry.confirmRelease(id, 0);
    }

    // -------------------------------------------------------------------------
    // Revocation
    // -------------------------------------------------------------------------

    function testRevokeReleaseMovesPointers() public {
        bytes32 id = _registerDefault();

        _anchor(id, keccak256("r0"), "v0");
        _anchor(id, keccak256("r1"), "v1");
        _anchor(id, keccak256("r2"), "v2");

        vm.prank(admin);
        registry.revokeRelease(id, 2);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 2);
        assertEq(uint256(project.latestConfirmed), 2);

        (uint32 index, WebIntegrityRegistry.Release memory release) = registry.getLatest(id);

        assertEq(uint256(index), 1);
        assertEq(release.manifestHash, keccak256("r1"));

        vm.prank(admin);
        registry.revokeRelease(id, 1);

        project = registry.getProject(id);

        assertEq(uint256(project.latest), 1);
        assertEq(uint256(project.latestConfirmed), 1);

        vm.prank(admin);
        registry.revokeRelease(id, 0);

        project = registry.getProject(id);

        assertEq(uint256(project.latest), 0);
        assertEq(uint256(project.latestConfirmed), 0);

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatest(id);

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatestConfirmed(id);
    }

    function testRevokeMiddleReleaseKeepsPointers() public {
        bytes32 id = _registerDefault();

        _anchor(id, keccak256("r0"), "v0");
        _anchor(id, keccak256("r1"), "v1");
        _anchor(id, keccak256("r2"), "v2");

        vm.prank(admin);
        registry.revokeRelease(id, 1);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 3);
        assertEq(uint256(project.latestConfirmed), 3);
        assertTrue(registry.getRelease(id, 1).revoked);
    }

    function testRevokeReleaseRejectsAlreadyRevoked() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");

        vm.prank(admin);
        registry.revokeRelease(id, 0);

        vm.expectRevert(WebIntegrityRegistry.AlreadyRevoked.selector);
        vm.prank(admin);
        registry.revokeRelease(id, 0);
    }

    function testRevokeReleaseRejectsOutOfRange() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.IndexOutOfRange.selector);
        vm.prank(admin);
        registry.revokeRelease(id, 0);
    }

    function testOnlyAdminCanRevoke() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");

        vm.expectRevert(WebIntegrityRegistry.NotAuthorized.selector);
        vm.prank(deployer);
        registry.revokeRelease(id, 0);
    }

    function testLatestConfirmedSkipsUnconfirmedOnRevoke() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, keccak256("r0"), "v0");
        _anchor(id, keccak256("r1"), "v1");
        _anchorAs(deployer, id, keccak256("r2"), "v2");

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 3);
        assertEq(uint256(project.latestConfirmed), 2);

        vm.prank(admin);
        registry.revokeRelease(id, 1);

        project = registry.getProject(id);

        assertEq(uint256(project.latest), 3);
        assertEq(uint256(project.latestConfirmed), 0);

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatestConfirmed(id);
    }

    function testRevokeRangeIsIdempotentAndRecalculates() public {
        bytes32 id = _registerDefault();

        for (uint32 i = 0; i < 5; ++i) {
            _anchor(id, keccak256(abi.encode("release", i)), "v");
        }

        vm.recordLogs();
        vm.prank(admin);
        registry.revokeRange(id, 1, 3);

        Vm.Log[] memory logs = vm.getRecordedLogs();

        assertEq(_countReleaseRevoked(logs), 3);

        for (uint32 i = 1; i <= 3; ++i) {
            assertTrue(registry.getRelease(id, i).revoked);
        }

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 5);
        assertEq(uint256(project.latestConfirmed), 5);

        vm.recordLogs();
        vm.prank(admin);
        registry.revokeRange(id, 1, 3);

        logs = vm.getRecordedLogs();

        assertEq(_countReleaseRevoked(logs), 0);
    }

    function testRevokeRangeAcrossUnconfirmed() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, keccak256("r0"), "v0");
        _anchorAs(deployer, id, keccak256("r1"), "v1");
        _anchor(id, keccak256("r2"), "v2");
        _anchorAs(deployer, id, keccak256("r3"), "v3");

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 4);
        assertEq(uint256(project.latestConfirmed), 3);

        vm.prank(admin);
        registry.revokeRange(id, 2, 3);

        project = registry.getProject(id);

        assertEq(uint256(project.latest), 2);
        assertEq(uint256(project.latestConfirmed), 0);

        assertTrue(registry.getRelease(id, 2).revoked);
        assertTrue(registry.getRelease(id, 3).revoked);
    }

    function testRevokeRangeRejectsInvalidBounds() public {
        bytes32 id = _registerDefault();

        _anchor(id, MANIFEST_HASH, "v1");

        vm.expectRevert(WebIntegrityRegistry.IndexOutOfRange.selector);
        vm.prank(admin);
        registry.revokeRange(id, 1, 0);

        vm.expectRevert(WebIntegrityRegistry.IndexOutOfRange.selector);
        vm.prank(admin);
        registry.revokeRange(id, 0, 1);
    }

    function testRevokeRangeAllReleases() public {
        bytes32 id = _registerDefault();

        _anchor(id, keccak256("r0"), "v0");
        _anchor(id, keccak256("r1"), "v1");
        _anchor(id, keccak256("r2"), "v2");

        vm.prank(admin);
        registry.revokeRange(id, 0, 2);

        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);

        assertEq(uint256(project.latest), 0);
        assertEq(uint256(project.latestConfirmed), 0);

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatest(id);
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    function testGetProjectRevertsForUnknownProject() public {
        vm.expectRevert(WebIntegrityRegistry.ProjectNotFound.selector);
        registry.getProject(bytes32(uint256(1)));
    }

    function testGetReleaseRevertsForUnknownProject() public {
        vm.expectRevert(WebIntegrityRegistry.ProjectNotFound.selector);
        registry.getRelease(bytes32(uint256(1)), 0);
    }

    function testGetReleaseRejectsOutOfRange() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.IndexOutOfRange.selector);
        registry.getRelease(id, 0);
    }

    function testGetLatestRevertsWithoutReleases() public {
        bytes32 id = _registerDefault();

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatest(id);
    }

    function testGetLatestConfirmedRevertsWithoutConfirmedReleases() public {
        bytes32 id = _register(admin, DOMAIN, deployer, true);

        _anchorAs(deployer, id, MANIFEST_HASH, "v1");

        vm.expectRevert(WebIntegrityRegistry.NoRelease.selector);
        registry.getLatestConfirmed(id);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    function _deriveId(string memory domain, address originalAdmin) internal pure returns (bytes32) {
        return keccak256(abi.encode(domain, originalAdmin));
    }

    function _register(
        address originalAdmin,
        string memory domain,
        address projectDeployer,
        bool requireConfirmation
    ) internal returns (bytes32 id) {
        id = _deriveId(domain, originalAdmin);

        vm.prank(originalAdmin);
        registry.registerProject(domain, projectDeployer, requireConfirmation);
    }

    function _registerDefault() internal returns (bytes32 id) {
        id = _register(admin, DOMAIN, deployer, false);
    }

    function _anchor(bytes32 id, bytes32 manifestHash, string memory version) internal {
        vm.prank(admin);
        registry.anchorRelease(id, manifestHash, version);
    }

    function _anchorAs(
        address caller,
        bytes32 id,
        bytes32 manifestHash,
        string memory version
    ) internal {
        vm.prank(caller);
        registry.anchorRelease(id, manifestHash, version);
    }

    function _stringOfLength(uint256 length, bytes1 char) internal pure returns (string memory) {
        bytes memory out = new bytes(length);

        for (uint256 i = 0; i < length; ++i) {
            out[i] = char;
        }

        return string(out);
    }

    function _countReleaseRevoked(Vm.Log[] memory logs) internal pure returns (uint256 count) {
        bytes32 signature = keccak256("ReleaseRevoked(bytes32,uint32)");

        for (uint256 i = 0; i < logs.length; ++i) {
            if (logs[i].topics[0] == signature) {
                ++count;
            }
        }
    }
}





































