// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

import {Script} from "forge-std/Script.sol";
import {console2} from "forge-std/console2.sol";
import {WebIntegrityRegistry} from "../src/WebIntegrityRegistry.sol";

/// @dev Deploys the registry. Project registration is a separate admin action.
contract Deploy is Script {
    function run() external returns (WebIntegrityRegistry registry) {
        uint256 deployerKey = vm.envUint("REBIS_DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        registry = new WebIntegrityRegistry();
        vm.stopBroadcast();

        console2.log("WebIntegrityRegistry deployed at", address(registry));
    }
}
