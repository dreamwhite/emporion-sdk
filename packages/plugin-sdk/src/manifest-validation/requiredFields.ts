import { pushValidationError } from './common';

export const validateRequiredManifestFields = (
  manifestRecord: Record<string, unknown>,
  errors: string[],
): void => {
  const required = ['id', 'name', 'version', 'capabilities', 'requestedPermissions', 'entry'];
  for (const field of required) {
    if (!manifestRecord[field]) {
      pushValidationError(errors, `Missing required field in manifest: ${field}`);
    }
  }
};
