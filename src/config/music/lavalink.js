import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function parseBoolean(value, defaultValue = false) {
    if (value === undefined || value === null || value === '') {
        return defaultValue;
    }
    return ['true', '1', 'yes'].includes(String(value).toLowerCase());
}

function parseNodesFromEnv() {
    const raw = process.env.LAVALINK_NODES?.trim();
    if (!raw) {
        return null;
    }

    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (error) {
        throw new Error(`LAVALINK_NODES must be valid JSON: ${error.message}`);
    }

    const nodes = Array.isArray(parsed) ? parsed : parsed?.nodes;
    if (!Array.isArray(nodes) || nodes.length === 0) {
        throw new Error('LAVALINK_NODES must be a non-empty JSON array (or an object containing a non-empty nodes array).');
    }
    return nodes;
}

function parseNodesPayload(parsed) {
    if (Array.isArray(parsed)) {
        return parsed;
    }
    if (Array.isArray(parsed?.nodes)) {
        return parsed.nodes;
    }
    return null;
}

function loadNodesFromFile() {
    const configuredFile = process.env.LAVALINK_NODES_FILE?.trim();
    const nodesFile = configuredFile
        ? path.resolve(configuredFile)
        : path.join(projectRoot, 'lavalink', 'nodes.json');

    if (!existsSync(nodesFile)) {
        return null;
    }

    try {
        const parsed = JSON.parse(readFileSync(nodesFile, 'utf8'));
        return parseNodesPayload(parsed);
    } catch (error) {
        throw new Error(`Could not load Lavalink nodes file "${nodesFile}": ${error.message}`);
    }
}

function createSingleNodeFromEnv() {
    const host = process.env.LAVALINK_HOST?.trim();
    if (!host) {
        return null;
    }

    const password = process.env.LAVALINK_PASSWORD;
    if (!password) {
        throw new Error('LAVALINK_PASSWORD is required when LAVALINK_HOST is configured.');
    }

    const port = Number(process.env.LAVALINK_PORT || 2333);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('LAVALINK_PORT must be a valid TCP port (1-65535).');
    }

    return [{
        host,
        port,
        password,
        secure: parseBoolean(process.env.LAVALINK_SECURE, false),
        name: process.env.LAVALINK_NAME || 'Main',
    }];
}

export function getLavalinkNodes() {
    // Explicit environment configuration must win over the repository's sample
    // public-node list. This is essential for Pterodactyl/private Lavalink installs.
    const fromJson = parseNodesFromEnv();
    if (fromJson?.length) {
        return fromJson;
    }

    const singleNode = createSingleNodeFromEnv();
    if (singleNode) {
        return singleNode;
    }

    const fromFile = loadNodesFromFile();
    if (fromFile?.length) {
        return fromFile;
    }

    return [];
}

export const lavalinkConfig = {
    nodes: getLavalinkNodes(),
    defaultSearchPlatform: process.env.LAVALINK_SEARCH_PLATFORM || 'ytmsearch',
    restVersion: process.env.LAVALINK_REST_VERSION || 'v4',
};

export default lavalinkConfig;
