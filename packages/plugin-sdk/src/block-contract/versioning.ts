import { asObjectRecord } from './schema'

/**
 * Result of resolving persisted block config against the current provider
 * config contract version.
 */
export type BlockConfigVersionResolution = {
  config: Record<string, unknown>
  configVersion: number
  migrated: boolean
  unsupportedFutureVersion: boolean
}

/**
 * Resolves a block config payload to the supported provider version. Older
 * configurations are marked for schema/default normalization by the host;
 * future configurations are rejected.
 */
export const resolveBlockConfigVersion = ({
  incomingConfig,
  incomingVersion,
  supportedVersion,
}: {
  incomingConfig: unknown
  incomingVersion: unknown
  supportedVersion: number
}): BlockConfigVersionResolution => {
  const sourceConfig = asObjectRecord(incomingConfig)
  const versionCandidate = Number(incomingVersion)
  const effectiveIncomingVersion =
    Number.isInteger(versionCandidate) && versionCandidate > 0
      ? versionCandidate
      : supportedVersion

  if (effectiveIncomingVersion === supportedVersion) {
    return {
      config: sourceConfig,
      configVersion: supportedVersion,
      migrated: false,
      unsupportedFutureVersion: false,
    }
  }

  if (effectiveIncomingVersion > supportedVersion) {
    return {
      config: sourceConfig,
      configVersion: effectiveIncomingVersion,
      migrated: false,
      unsupportedFutureVersion: true,
    }
  }

  return {
    config: sourceConfig,
    configVersion: supportedVersion,
    migrated: true,
    unsupportedFutureVersion: false,
  }
}
