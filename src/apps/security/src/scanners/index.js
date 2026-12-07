// The scanner adapter (root design.md §9): one interface, scan(kind, target, policies) → findings and sbom(target), for
// secrets, sast, sca, licence, iac, image and dast. No real scanner is built yet (roadmap CHG-010): until one is, there
// is no scanner and scanning shows as Unavailable (CHG-009); nothing pretends to scan. A real adapter runs the tool
// inside a harness sandbox on the repository's base image, never from a route or a service. Tests hand register() a
// fake of their own (test/fixtures/fake-scanner.js).
const ADAPTERS = {};

/** The scanner named by SECURITY_SCANNER, or null (Unavailable) when none is set. */
export function createScanner({ name = '' } = {}) {
  if (!name) return null;
  const make = ADAPTERS[name];
  if (!make) throw new Error(`No "${name}" scanner: no real scanner is built yet (roadmap CHG-010), so Security scanning is unavailable. Unset SECURITY_SCANNER.`);
  return make();
}

export const UNAVAILABLE_TEXT = 'Security scanning is unavailable: no scanner is configured yet (roadmap CHG-010).';
