// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title FileEventRegistry
 * @notice Append-only, idempotent registry of hashed file-lifecycle events
 *         (upload / update / share / revoke / delete) for DecentraCloud.
 *         No file names, user identifiers or content are stored on-chain, only
 *         keccak256 digests, so the audit trail is verifiable without leaking data.
 * @dev    `owner` is intended to be handed over to a Safe multisig. Recorders are
 *         the backend signer accounts allowed to append events.
 */
contract FileEventRegistry {
    address public owner;
    mapping(address => bool) public recorders;
    mapping(bytes32 => bool) public recorded;

    event FileEventRecorded(
        bytes32 indexed eventHash,
        bytes32 indexed fileHash,
        bytes32 indexed eventTypeHash,
        bytes32 actorHash,
        uint256 timestamp
    );
    event RecorderUpdated(address indexed recorder, bool allowed);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error NotRecorder();
    error ZeroAddress();
    error AlreadyRecorded(bytes32 eventHash);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyRecorder() {
        if (!recorders[msg.sender]) revert NotRecorder();
        _;
    }

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert ZeroAddress();
        owner = initialOwner;
        recorders[initialOwner] = true;
        emit OwnershipTransferred(address(0), initialOwner);
        emit RecorderUpdated(initialOwner, true);
    }

    function recordEvent(
        bytes32 eventHash,
        bytes32 fileHash,
        bytes32 eventTypeHash,
        bytes32 actorHash,
        uint256 timestamp
    ) external onlyRecorder {
        if (recorded[eventHash]) revert AlreadyRecorded(eventHash);
        recorded[eventHash] = true;
        emit FileEventRecorded(eventHash, fileHash, eventTypeHash, actorHash, timestamp);
    }

    function setRecorder(address recorder, bool allowed) external onlyOwner {
        if (recorder == address(0)) revert ZeroAddress();
        recorders[recorder] = allowed;
        emit RecorderUpdated(recorder, allowed);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
