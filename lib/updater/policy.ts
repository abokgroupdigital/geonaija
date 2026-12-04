export type Sensitivity = "LOW" | "MEDIUM" | "HIGH";
type FieldType = "string" | "int" | "float" | "string[]";

export interface FieldPolicy {
  sensitivity: Sensitivity;
  type: FieldType;
  /** Category key used in DataSource.allowedCategories. */
  category: string;
}

/**
 * The ONLY fields the engine may ever change. Anything not listed is rejected before
 * it reaches a verifier. Risk follows the spec: office holders / government = HIGH,
 * population / economic / infrastructure = MEDIUM, descriptive content = LOW.
 */
export const FIELD_POLICY: Record<string, Record<string, FieldPolicy>> = {
  State: {
    governorName: { sensitivity: "HIGH", type: "string", category: "governors" },
    capital: { sensitivity: "HIGH", type: "string", category: "capitals" },
    population: { sensitivity: "MEDIUM", type: "int", category: "population" },
    landAreaKm2: { sensitivity: "MEDIUM", type: "float", category: "geography" },
    infrastructureOverview: { sensitivity: "MEDIUM", type: "string", category: "infrastructure" },
    investmentOverview: { sensitivity: "MEDIUM", type: "string", category: "economy" },
    contactAddress: { sensitivity: "MEDIUM", type: "string", category: "government" },
    contactPhone: { sensitivity: "MEDIUM", type: "string", category: "government" },
    contactEmail: { sensitivity: "MEDIUM", type: "string", category: "government" },
    tourismOverview: { sensitivity: "LOW", type: "string", category: "tourism" },
    touristAttractions: { sensitivity: "LOW", type: "string[]", category: "tourism" },
    agricultureOverview: { sensitivity: "LOW", type: "string", category: "agriculture" },
    mainCrops: { sensitivity: "LOW", type: "string[]", category: "agriculture" },
    keySectors: { sensitivity: "LOW", type: "string[]", category: "economy" },
    notableInstitutions: { sensitivity: "LOW", type: "string[]", category: "education" },
  },
};

export function getFieldPolicy(entityType: string, field: string): FieldPolicy | null {
  return FIELD_POLICY[entityType]?.[field] ?? null;
}

export function classifyRisk(entityType: string, field: string): Sensitivity {
  // Unknown fields are treated as HIGH (and are also non-applicable).
  return getFieldPolicy(entityType, field)?.sensitivity ?? "HIGH";
}

export function fieldsForCategories(entityType: string, categories: string[]): string[] {
  const set = new Set(categories);
  return Object.entries(FIELD_POLICY[entityType] ?? {})
    .filter(([, p]) => set.has(p.category))
    .map(([f]) => f);
}

/** Validates and coerces an untrusted proposed value to the column's real type. Throws on mismatch. */
export function coerceValue(entityType: string, field: string, value: unknown): string | number | string[] {
  const p = getFieldPolicy(entityType, field);
  if (!p) throw new Error(`Field ${entityType}.${field} is not updatable by the engine`);
  switch (p.type) {
    case "string": {
      if (typeof value !== "string" || !value.trim()) throw new Error(`${field} must be a non-empty string`);
      if (value.length > 4000) throw new Error(`${field} is too long`);
      return value.trim();
    }
    case "int": {
      const n = typeof value === "string" ? Number(value.replace(/[,\s]/g, "")) : value;
      if (typeof n !== "number" || !Number.isInteger(n) || n <= 0) throw new Error(`${field} must be a positive integer`);
      return n;
    }
    case "float": {
      const n = typeof value === "string" ? Number(value.replace(/[,\s]/g, "")) : value;
      if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) throw new Error(`${field} must be a positive number`);
      return n;
    }
    case "string[]": {
      if (!Array.isArray(value) || value.length === 0 || value.some((v) => typeof v !== "string" || !v.trim())) {
        throw new Error(`${field} must be a non-empty array of strings`);
      }
      return (value as string[]).map((v) => v.trim()).slice(0, 50);
    }
  }
}

export function valuesEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}
