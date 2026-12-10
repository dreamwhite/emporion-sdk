import {
  SEMVER_LIKE_REGEX,
  pushValidationError,
} from './common';

const PLUGIN_ID_REGEX = /^[a-z0-9-_]+$/;

export const validateManifestIdentity = ({
  id,
  version,
  platformApiVersion,
  minRunnerVersion,
  errors,
}: {
  id: string;
  version: string;
  platformApiVersion: string;
  minRunnerVersion: string;
  errors: string[];
}): void => {
  if (id && !PLUGIN_ID_REGEX.test(id)) {
    pushValidationError(
      errors,
      'Plugin ID must contain only lowercase letters, numbers, hyphens, and underscores',
    );
  }
  if (version && !SEMVER_LIKE_REGEX.test(version)) {
    pushValidationError(errors, 'Version must follow semantic versioning (e.g., 1.0.0)');
  }
  if (platformApiVersion && !SEMVER_LIKE_REGEX.test(platformApiVersion)) {
    pushValidationError(errors, 'platformApiVersion must follow semantic versioning (e.g., 1.0.0)');
  }
  if (minRunnerVersion && !SEMVER_LIKE_REGEX.test(minRunnerVersion)) {
    pushValidationError(errors, 'minRunnerVersion must follow semantic versioning (e.g., 1.0.0)');
  }
};
