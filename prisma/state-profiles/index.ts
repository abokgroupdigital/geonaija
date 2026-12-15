import type { StateProfileSeed } from "./types";
import { kogi } from "./kogi";
import { nasarawa } from "./nasarawa";

/**
 * Add a state by creating prisma/state-profiles/<state>.ts and listing it here. A state with no file still gets the
 * constitutional facts (LGAs, senatorial districts) and every profile section it has data for.
 */
export const STATE_PROFILES: StateProfileSeed[] = [kogi, nasarawa];
