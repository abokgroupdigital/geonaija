export interface GovernorPhotoFields {
  governorName: string | null;
  governorPhotoUrl: string | null;
  governorPhotoStatus: string;
  governorPhotoFor: string | null;
}

/**
 * A governor's photo is shown only when it was approved AND was approved for the person who is
 * governor NOW. If the governor changes (e.g. the update engine applies a new name), the old photo
 * stops showing immediately — a former governor's face is never displayed as the current one.
 */
export function governorPhotoVisible(s: GovernorPhotoFields): boolean {
  return s.governorPhotoStatus === "APPROVED" && !!s.governorPhotoUrl && !!s.governorName && s.governorPhotoFor?.trim().toLowerCase() === s.governorName.trim().toLowerCase();
}
