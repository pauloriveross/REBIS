// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {WebIntegrityRegistry} from "../../src/WebIntegrityRegistry.sol";

/// @dev Stateful driver for the registry invariants.
///      It pranks as the admin or the current deployer so the fuzzer explores
///      the full state space without needing those keys.
contract RegistryHandler {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    WebIntegrityRegistry public immutable registry;
    bytes32 public immutable id;
    address public immutable admin;
    address public immutable deployer;
    address public immutable altDeployer;

    /// @dev Successful anchorRelease calls. Must always equal releaseCount.
    uint256 public anchored;

    constructor(
        WebIntegrityRegistry registry_,
        bytes32 id_,
        address admin_,
        address deployer_,
        address altDeployer_
    ) {
        registry = registry_;
        id = id_;
        admin = admin_;
        deployer = deployer_;
        altDeployer = altDeployer_;
    }

    function anchorAsAdmin(bytes32 manifestHash, uint256 rawVersionLength) external {
        if (manifestHash == bytes32(0)) {
            manifestHash = bytes32(uint256(1));
        }

        vm.prank(admin);
        registry.anchorRelease(id, manifestHash, _version(rawVersionLength));
        ++anchored;
    }

    function anchorAsDeployer(bytes32 manifestHash) external {
        address currentDeployer = registry.getProject(id).deployer;
        if (currentDeployer == address(0)) return;

        if (manifestHash == bytes32(0)) {
            manifestHash = bytes32(uint256(1));
        }

        vm.prank(currentDeployer);
        registry.anchorRelease(id, manifestHash, "v");
        ++anchored;
    }

    function confirm(uint256 seed) external {
        uint32 count = registry.getProject(id).releaseCount;
        if (count == 0) return;

        uint32 index = uint32(seed % count);
        WebIntegrityRegistry.Release memory rel = registry.getRelease(id, index);
        if (rel.confirmed || rel.revoked) return;

        vm.prank(admin);
        registry.confirmRelease(id, index);
    }

    function revoke(uint256 seed) external {
        uint32 count = registry.getProject(id).releaseCount;
        if (count == 0) return;

        uint32 index = uint32(seed % count);
        if (registry.getRelease(id, index).revoked) return;

        vm.prank(admin);
        registry.revokeRelease(id, index);
    }

    function revokeRange(uint256 fromSeed, uint256 toSeed) external {
        uint32 count = registry.getProject(id).releaseCount;
        if (count == 0) return;

        // forge-lint: disable-next-line(unsafe-typecast)
        uint32 a = uint32(fromSeed % count);
        // forge-lint: disable-next-line(unsafe-typecast)
        uint32 b = uint32(toSeed % count);
        uint32 from = a <= b ? a : b;
        uint32 to = a <= b ? b : a;

        vm.prank(admin);
        registry.revokeRange(id, from, to);
    }

    function toggleConfirmation() external {
        bool next = !registry.getProject(id).requireConfirmation;

        vm.prank(admin);
        registry.setRequireConfirmation(id, next);
    }

    function rotateDeployer(uint256 seed) external {
        uint256 choice = seed % 4;
        address next;

        if (choice == 0) {
            next = deployer;
        } else if (choice == 1) {
            next = altDeployer;
        } else if (choice == 2) {
            next = address(0);
        } else {
            next = admin;
        }

        vm.prank(admin);
        registry.setDeployer(id, next);
    }

    function _version(uint256 rawLength) private pure returns (string memory) {
        uint256 length = rawLength % 65;
        bytes memory out = new bytes(length);

        for (uint256 i = 0; i < length; ++i) {
            out[i] = 0x76;
        }

        return string(out);
    }
}

contract WebIntegrityRegistryInvariantTest is Test {
    WebIntegrityRegistry private registry;
    RegistryHandler private handler;

    address private admin;
    address private deployer;
    address private altDeployer;

    string private constant DOMAIN = "invariant.rebis.xyz";
    bytes32 private id;

    function setUp() public {
        admin = makeAddr("invariantAdmin");
        deployer = makeAddr("invariantDeployer");
        altDeployer = makeAddr("invariantAltDeployer");

        registry = new WebIntegrityRegistry();

        vm.prank(admin);
        registry.registerProject(DOMAIN, deployer, true);

        id = keccak256(abi.encode(DOMAIN, admin));

        handler = new RegistryHandler(registry, id, admin, deployer, altDeployer);
        targetContract(address(handler));
    }

    /// @dev The latest pointer is empty or points to a non-revoked release.
    function invariant_LatestPointsToNonRevokedRelease() public view {
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);
        assertLe(uint256(project.latest), uint256(project.releaseCount));
        if (project.latest == 0) return;

        WebIntegrityRegistry.Release memory release = registry.getRelease(id, project.latest - 1);
        assertFalse(release.revoked);
    }

    /// @dev The latest confirmed pointer is empty or points to a confirmed, non-revoked release.
    function invariant_LatestConfirmedPointsToConfirmedRelease() public view {
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);
        assertLe(uint256(project.latestConfirmed), uint256(project.releaseCount));
        if (project.latestConfirmed == 0) return;

        WebIntegrityRegistry.Release memory release =
            registry.getRelease(id, project.latestConfirmed - 1);
        assertTrue(release.confirmed);
        assertFalse(release.revoked);
    }

    /// @dev A confirmed release can never be newer than the latest release.
    function invariant_LatestConfirmedNeverExceedsLatest() public view {
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);
        assertLe(uint256(project.latestConfirmed), uint256(project.latest));
    }

    /// @dev releaseCount grows by exactly one per successful anchor and never shrinks.
    function invariant_ReleaseCountEqualsSuccessfulAnchors() public view {
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);
        assertEq(uint256(project.releaseCount), handler.anchored());
    }

    /// @dev Both pointers always stay inside the stored release range.
    function invariant_PointersStayInRange() public view {
        WebIntegrityRegistry.ProjectView memory project = registry.getProject(id);
        assertLe(uint256(project.latest), uint256(project.releaseCount));
        assertLe(uint256(project.latestConfirmed), uint256(project.releaseCount));
    }
}
