export const SEMVER_LIKE_REGEX = /^\d+\.\d+\.\d+/;

export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export const isPositiveInteger = (value: unknown): boolean =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

export const pushValidationError = (errors: string[], message: string): void => {
  errors.push(message);
};

export const trimString = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';
