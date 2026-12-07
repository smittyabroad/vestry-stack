// Runtime tenant configuration. Hosted tenants (provisioned by pod-manager)
// get RUNTIME_CHURCH_NAME injected; the platform instance at joy-project.org/vestry
// runs without it and keeps the default Joy Project branding.
export function getChurchName(): string | null {
  return process.env.RUNTIME_CHURCH_NAME?.trim() || null;
}
