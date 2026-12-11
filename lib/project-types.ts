export const PROJECT_TYPES = ["Residential", "Civic", "Workplace", "Mixed-use"] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number];

export function getProjectType(value: unknown): ProjectType | undefined {
  return PROJECT_TYPES.find((type) => type === value);
}
