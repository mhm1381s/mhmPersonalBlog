export function ownerMatches(actual: unknown, configured: string | undefined) {
  return Boolean(configured && /^\d+$/.test(configured) && String(actual) === configured);
}
