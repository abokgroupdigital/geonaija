/**
 * The logic behind the sign-in / sign-up mascot, kept free of React and the DOM so it can be tested.
 * The mascot REACTS to the real Clerk form; it never takes part in authentication.
 */
export type MascotFocus = "idle" | "email" | "password" | "success";

export interface FieldInfo { name?: string | null; type?: string | null; id?: string | null; autocomplete?: string | null }

/** Which kind of field is this? Clerk's password input keeps name="password" even when "show password" turns its type into "text". */
export function isPasswordField(f: FieldInfo): boolean {
  const hay = `${f.name ?? ""} ${f.id ?? ""} ${f.autocomplete ?? ""}`.toLowerCase();
  return (f.type ?? "").toLowerCase() === "password" || hay.includes("password");
}

/** "password" for password fields, "email" for every other text field (identifier, email, name, verification code), null for non-fields. */
export function focusFromField(f: FieldInfo & { tag?: string }): Exclude<MascotFocus, "idle" | "success"> | null {
  const tag = (f.tag ?? "input").toLowerCase();
  if (tag !== "input" && tag !== "textarea") return null;
  const type = (f.type ?? "text").toLowerCase();
  if (["checkbox", "radio", "button", "submit", "hidden", "file", "image", "range", "color"].includes(type)) return null;
  return isPasswordField(f) ? "password" : "email";
}

/** How far through a typical email address the cursor is (0..1); the mascot's eyes follow it a little. */
export function gazeFromLength(length: number, typical = 28): number {
  if (!Number.isFinite(length) || length <= 0) return 0;
  return Math.min(1, length / typical);
}

/** Success is shown ONLY when Clerk itself reports a signed-in session. A form submission, a button click or a spinner is never success. */
export function resolveMascotFocus(focus: MascotFocus, clerkSaysSignedIn: boolean | undefined): MascotFocus {
  return clerkSaysSignedIn === true ? "success" : focus === "success" ? "idle" : focus;
}

export type MascotRenderer = "3d" | "lite";

export interface DeviceInfo {
  webgl: boolean;
  cores?: number;
  memoryGb?: number;
  saveData?: boolean;
}

/**
 * 3D where the device can afford it (the scene is a few dozen primitives, so mid-range phones are fine); the lightweight 2D mascot with no
 * WebGL, on clearly weak devices (one core, or 1 GB of memory or less) and when the user asked to save data. Two cores is NOT treated as weak:
 * privacy-focused browsers report 2 for every machine, and Chrome reports 2 GB for phones with 3 GB.
 */
export function chooseMascotRenderer(d: DeviceInfo): MascotRenderer {
  if (!d.webgl) return "lite";
  if (d.saveData) return "lite";
  if (typeof d.cores === "number" && d.cores > 0 && d.cores <= 1) return "lite";
  if (typeof d.memoryGb === "number" && d.memoryGb > 0 && d.memoryGb <= 1) return "lite";
  return "3d";
}

/** Can this browser create a WebGL context at all? `makeCanvas` is injectable for tests. */
export function webglAvailable(makeCanvas: () => { getContext: (id: string) => unknown } = () => document.createElement("canvas")): boolean {
  try {
    const c = makeCanvas();
    return Boolean(c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}
