// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.39;

import {Test} from "forge-std/Test.sol";
import {Vm} from "forge-std/Vm.sol";
import {WebIntegrityRegistry} from "../../src/WebIntegrityRegistry.sol";

contract WebIntegrityRegistry is Test {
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

    event ReleasedAnchored(
        bytes32 indexed id,
        uint indexed index,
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


}