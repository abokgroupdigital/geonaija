import pkg from "../package.json";

/** The release number shown to people (footers) and reported by diagnostics. package.json is the only place it is set. */
export const APP_VERSION: string = pkg.version;
