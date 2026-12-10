import { pushValidationError } from './common';

export const validateRequestedPermissions = ({
  requestedPermissions,
  errors,
}: {
  requestedPermissions: { externalHosts?: unknown; data?: unknown } | undefined;
  errors: string[];
}): void => {
  if (
    !requestedPermissions ||
    !Array.isArray(requestedPermissions.externalHosts) ||
    !Array.isArray(requestedPermissions.data)
  ) {
    pushValidationError(errors, 'requestedPermissions must have externalHosts and data arrays');
  }
};
