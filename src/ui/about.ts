declare const __APP_VERSION__: string;

/** This build's version, from package.json. */
export const APP_VERSION = __APP_VERSION__;

/** Who made it. */
export const AUTHORS = ['Oldsmob1le'];

export const LINKS = {
  repository: 'https://github.com/Oldsmob1le/ro-helper',
  discord: 'https://discord.gg/VBNn86EmDd',
};

/**
 * The remote AI server is disabled in this fork: requests go directly to the user's DeepSeek API key.
 */
export const AI_SERVER = '';

/** The GitHub release page of a version: what is new in it. */
export const releaseUrl = (version: string) => `${LINKS.repository}/releases/tag/v${version}`;
