// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {WebIntegrityRegistry} from "../src/WebIntegrityRegistry.sol";

/// @dev Seeds the throwaway gas project with releases for the S4 spike.
///      Resumable: reads releaseCount and anchors up to RELEASE_COUNT, so a
///      failed run can be restarted without creating duplicate indices.
contract SeedGas is Script {
    uint32 internal constant RELEASE_COUNT = 161;
    uint32 internal constant PROGRESS_EVERY = 20;
    string internal constant VERSION = "seed";

    function run() external {
        uint256 deployerKey = vm.envUint("REBIS_DEPLOYER_PRIVATE_KEY");
        WebIntegrityRegistry registry = WebIntegrityRegistry(vm.envAddress("REBIS_REGISTRY"));
        bytes32 id = vm.envBytes32("REBIS_GAS_PROJECT_ID");

        uint32 seeded = registry.getProject(id).releaseCount;
        require(seeded <= RELEASE_COUNT, "SeedGas: project already seeded");
        console2.log("resuming at release:", seeded);

        vm.startBroadcast(deployerKey);
        for (uint32 i = seeded; i < RELEASE_COUNT; ++i) {
            // Hash is deterministic per index, so a rerun is idempotent in content.
            registry.anchorRelease(id, keccak256(abi.encode(id, i)), VERSION);

            if ((i + 1) % PROGRESS_EVERY == 0) {
                console2.log("anchored:", uint256(i) + 1);
            }
        }
        vm.stopBroadcast();

        console2.log("releaseCount:", RELEASE_COUNT);
        console2.logBytes32(id);
    }
}
