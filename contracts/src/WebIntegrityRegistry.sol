// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.28;

/// @title WebIntegrityRegistry
/// @notice Anchors integrity manifests for static frontends and dApps.
/// @dev Stores only the data needed to verify a release: project configuration,
///      release hashes, and the latest pointers. Domains, versions, and the
///      original admin travel in events, not in storage.
contract WebIntegrityRegistry {
    // -------------------------------------------------------------------------
    // Types
    // -------------------------------------------------------------------------

    /// @dev Packed into exactly three storage slots. Do not reorder fields.
    struct Project {
        address admin; // slot 0, bytes 0..19
        uint32 releaseCount; // slot 0, bytes 20..23
        uint32 latest; // slot 0, bytes 24..27 (index + 1; 0 = none)
        uint32 latestConfirmed; // slot 0, bytes 28..31 (index + 1; 0 = none)
        address deployer; // slot 1, bytes 0..19
        bool requireConfirmation; // slot 1, byte 20
        address pendingAdmin; // slot 2, bytes 0..19
    }

    /// @dev Packed into exactly two storage slots. Do not reorder fields.
    struct Release {
        bytes32 manifestHash; // slot 0
        uint64 timestamp; // slot 1, bytes 0..7
        bool revoked; // slot 1, byte 8
        bool confirmed; // slot 1, byte 9
    }

    /// @dev Read-only projection returned by {getProject}.
    struct ProjectView {
        address admin;
        address deployer;
        address pendingAdmin;
        bool requireConfirmation;
        uint32 releaseCount;
        uint32 latest;
        uint32 latestConfirmed;
    }

    // -------------------------------------------------------------------------
    // Storage
    // -------------------------------------------------------------------------

    /// @dev projectId => project configuration.
    mapping(bytes32 id => Project project) private _projects;

    /// @dev projectId => append-only release list.
    mapping(bytes32 id => Release[] releases) private _releases;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @notice Emitted once when a project is registered.
    /// @dev The original admin is only available here and in the transaction.
    event ProjectRegistered(
        bytes32 indexed id,
        address indexed admin,
        string domain,
        address deployer,
        bool requireConfirmation
    );

    /// @notice Emitted for every anchored release.
    event ReleaseAnchored(
        bytes32 indexed id,
        uint32 indexed index,
        bytes32 manifestHash,
        string version,
        bool confirmed
    );

    /// @notice Emitted when an unconfirmed release is approved by the admin.
    event ReleaseConfirmed(bytes32 indexed id, uint32 indexed index);

    /// @notice Emitted for every release that becomes revoked.
    event ReleaseRevoked(bytes32 indexed id, uint32 indexed index);

    /// @notice Emitted when the deployer key is rotated or disabled.
    event DeployerChanged(
        bytes32 indexed id, address indexed oldDeployer, address indexed newDeployer
    );

    /// @notice Emitted when a new admin proposal replaces the previous one.
    event AdminProposed(
        bytes32 indexed id, address indexed currentAdmin, address indexed pendingAdmin
    );

    /// @notice Emitted when the pending admin accepts the role.
    event AdminAccepted(bytes32 indexed id, address indexed oldAdmin, address indexed newAdmin);

    /// @notice Emitted when confirmation mode changes.
    event ConfirmationModeChanged(bytes32 indexed id, bool requireConfirmation);

    // -------------------------------------------------------------------------
    // Errors
    // -------------------------------------------------------------------------

    error NotAuthorized();
    error ProjectNotFound();
    error ProjectExists();
    error InvalidDomain();
    error InvalidVersion();
    error ZeroHash();
    error IndexOutOfRange();
    error AlreadyRevoked();
    error AlreadyConfirmed();
    error ReleaseRevokedError();
    error NoPendingAdmin();
    error NoRelease();

    // -------------------------------------------------------------------------
    // Registration
    // -------------------------------------------------------------------------

    /// @notice Registers a project for the caller.
    /// @dev The id is derived from the domain and the original admin
    ///      (msg.sender). The admin is not part of the id, so rotating it later
    ///      keeps the same projectId.
    /// @param domain Lowercase domain without a trailing dot.
    /// @param deployer Address allowed to anchor releases; zero disables it.
    /// @param requireConfirmation Whether deployer releases start unconfirmed.
    function registerProject(string calldata domain, address deployer, bool requireConfirmation)
        external
    {
        _validateDomain(domain);

        bytes32 id = keccak256(abi.encode(domain, msg.sender));
        if (_projects[id].admin != address(0)) revert ProjectExists();

        _projects[id] = Project({
            admin: msg.sender,
            releaseCount: 0,
            latest: 0,
            latestConfirmed: 0,
            deployer: deployer,
            requireConfirmation: requireConfirmation,
            pendingAdmin: address(0)
        });

        emit ProjectRegistered(id, msg.sender, domain, deployer, requireConfirmation);
    }

    // -------------------------------------------------------------------------
    // Project administration
    // -------------------------------------------------------------------------

    /// @notice Replaces the deployer key authorized to anchor releases.
    /// @param newDeployer New deployer address; address(0) disables it.
    function setDeployer(bytes32 id, address newDeployer) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        address oldDeployer = project.deployer;
        project.deployer = newDeployer;

        emit DeployerChanged(id, oldDeployer, newDeployer);
    }

    /// @notice Enables or disables confirmation for future deployer anchors.
    /// @dev Already anchored releases keep their current confirmed flag.
    function setRequireConfirmation(bytes32 id, bool requireConfirmation) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        project.requireConfirmation = requireConfirmation;

        emit ConfirmationModeChanged(id, requireConfirmation);
    }

    /// @notice Proposes a new admin. A new proposal replaces the previous one.
    /// @param newAdmin Next admin; address(0) cancels the pending proposal.
    function proposeAdmin(bytes32 id, address newAdmin) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        project.pendingAdmin = newAdmin;

        emit AdminProposed(id, project.admin, newAdmin);
    }

    /// @notice Accepts the pending admin role. Only the pending admin can call it.
    function acceptAdmin(bytes32 id) external {
        Project storage project = _project(id);

        address pendingAdmin = project.pendingAdmin;
        if (pendingAdmin == address(0)) revert NoPendingAdmin();
        if (msg.sender != pendingAdmin) revert NotAuthorized();

        address oldAdmin = project.admin;
        project.admin = pendingAdmin;
        project.pendingAdmin = address(0);

        emit AdminAccepted(id, oldAdmin, pendingAdmin);
    }

    // -------------------------------------------------------------------------
    // Releases
    // -------------------------------------------------------------------------

    /// @notice Anchors a new release.
    /// @dev The admin always creates a confirmed release. The deployer creates
    ///      an unconfirmed release only when requireConfirmation is enabled.
    ///      An unconfirmed release still updates `latest`, so a compromised CI
    ///      pipeline becomes visible to `verify` and `watch`.
    /// @param manifestHash Hash of the canonical manifest; cannot be zero.
    /// @param version Informational version string; at most 64 bytes.
    function anchorRelease(bytes32 id, bytes32 manifestHash, string calldata version) external {
        Project storage project = _project(id);

        bool isAdmin = msg.sender == project.admin;
        bool isDeployer = project.deployer != address(0) && msg.sender == project.deployer;
        if (!isAdmin && !isDeployer) revert NotAuthorized();

        if (manifestHash == 0) revert ZeroHash();
        if (bytes(version).length > 64) revert InvalidVersion();

        bool confirmed = isAdmin || !project.requireConfirmation;

        uint32 index = project.releaseCount;
        _releases[id].push(
            Release({
                manifestHash: manifestHash,
                // uint64 is safe for block.timestamp for the foreseeable future.
                // forge-lint: disable-next-line(unsafe-typecast)
                timestamp: uint64(block.timestamp),
                revoked: false,
                confirmed: confirmed
            })
        );

        project.releaseCount = index + 1;
        project.latest = index + 1;
        if (confirmed) {
            project.latestConfirmed = index + 1;
        }

        emit ReleaseAnchored(id, index, manifestHash, version, confirmed);
    }

    /// @notice Confirms a release anchored by the deployer.
    /// @dev Confirming an old release never moves `latestConfirmed` backwards.
    function confirmRelease(bytes32 id, uint32 index) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        if (index >= project.releaseCount) revert IndexOutOfRange();

        Release storage release = _releases[id][index];
        if (release.revoked) revert ReleaseRevokedError();
        if (release.confirmed) revert AlreadyConfirmed();

        release.confirmed = true;
        if (index + 1 > project.latestConfirmed) {
            project.latestConfirmed = index + 1;
        }

        emit ReleaseConfirmed(id, index);
    }

    /// @notice Revokes a single release.
    /// @dev Reverts if the release is already revoked.
    function revokeRelease(bytes32 id, uint32 index) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        if (index >= project.releaseCount) revert IndexOutOfRange();

        Release storage release = _releases[id][index];
        if (release.revoked) revert AlreadyRevoked();

        release.revoked = true;

        uint32 pointer = index + 1;
        if (project.latest == pointer) {
            project.latest = _latestActiveBefore(id, index);
        }
        if (project.latestConfirmed == pointer) {
            project.latestConfirmed = _latestConfirmedBefore(id, index);
        }

        emit ReleaseRevoked(id, index);
    }

    /// @notice Revokes an inclusive range of releases.
    /// @dev Already revoked releases are skipped, so the call is idempotent.
    ///      Pointers are recomputed once after the whole range is processed.
    function revokeRange(bytes32 id, uint32 from, uint32 to) external {
        Project storage project = _project(id);
        _requireAdmin(project);

        if (from > to || to >= project.releaseCount) revert IndexOutOfRange();

        for (uint32 index = from; index <= to; ++index) {
            Release storage release = _releases[id][index];
            if (release.revoked) continue;

            release.revoked = true;
            emit ReleaseRevoked(id, index);
        }

        if (_pointerInRange(project.latest, from, to)) {
            project.latest = _latestActiveBefore(id, from);
        }
        if (_pointerInRange(project.latestConfirmed, from, to)) {
            project.latestConfirmed = _latestConfirmedBefore(id, from);
        }
    }

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    /// @notice Returns the project configuration and release pointers.
    function getProject(bytes32 id) external view returns (ProjectView memory) {
        Project storage project = _project(id);

        return ProjectView({
            admin: project.admin,
            deployer: project.deployer,
            pendingAdmin: project.pendingAdmin,
            requireConfirmation: project.requireConfirmation,
            releaseCount: project.releaseCount,
            latest: project.latest,
            latestConfirmed: project.latestConfirmed
        });
    }

    /// @notice Returns a release by zero-based index.
    function getRelease(bytes32 id, uint32 index) external view returns (Release memory) {
        Project storage project = _project(id);
        if (index >= project.releaseCount) revert IndexOutOfRange();

        return _releases[id][index];
    }

    /// @notice Returns the latest non-revoked release, confirmed or not.
    /// @return index Zero-based index of the release.
    /// @return release Release data.
    function getLatest(bytes32 id) external view returns (uint32 index, Release memory release) {
        Project storage project = _project(id);
        if (project.latest == 0) revert NoRelease();

        index = project.latest - 1;
        release = _releases[id][index];
    }

    /// @notice Returns the latest confirmed and non-revoked release.
    /// @return index Zero-based index of the release.
    /// @return release Release data.
    function getLatestConfirmed(bytes32 id)
        external
        view
        returns (uint32 index, Release memory release)
    {
        Project storage project = _project(id);
        if (project.latestConfirmed == 0) revert NoRelease();

        index = project.latestConfirmed - 1;
        release = _releases[id][index];
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    /// @dev Reverts if the project does not exist and returns its storage slot.
    function _project(bytes32 id) private view returns (Project storage project) {
        project = _projects[id];
        if (project.admin == address(0)) revert ProjectNotFound();
    }

    /// @dev Reverts unless the caller is the current admin.
    function _requireAdmin(Project storage project) private view {
        if (msg.sender != project.admin) revert NotAuthorized();
    }

    /// @dev Cheap on-chain validation. Full IDNA normalization belongs to core.
    function _validateDomain(string calldata domain) private pure {
        bytes memory raw = bytes(domain);
        uint256 length = raw.length;

        if (length == 0 || length > 253 || raw[length - 1] == 0x2e) {
            revert InvalidDomain();
        }

        bool hasUppercase = false;
        for (uint256 i = 0; i < length; ++i) {
            uint8 char = uint8(raw[i]);
            if (char >= 0x41 && char <= 0x5a) {
                hasUppercase = true;
                break;
            }
        }

        if (hasUppercase) revert InvalidDomain();
    }

    /// @dev Returns the pointer of the newest non-revoked release below
    ///      `before`, or zero if there is none.
    function _latestActiveBefore(bytes32 id, uint32 before) private view returns (uint32) {
        uint32 index = before;
        while (index > 0) {
            unchecked {
                --index;
            }
            if (!_releases[id][index].revoked) return index + 1;
        }
        return 0;
    }

    /// @dev Returns the pointer of the newest confirmed and non-revoked release
    ///      below `before`, or zero if there is none.
    function _latestConfirmedBefore(bytes32 id, uint32 before) private view returns (uint32) {
        uint32 index = before;
        while (index > 0) {
            unchecked {
                --index;
            }
            Release storage release = _releases[id][index];
            if (release.confirmed && !release.revoked) return index + 1;
        }
        return 0;
    }

    /// @dev True when a one-based pointer falls inside the zero-based range.
    function _pointerInRange(uint32 pointer, uint32 from, uint32 to) private pure returns (bool) {
        return pointer > from && pointer <= to + 1;
    }
}
