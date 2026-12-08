/**
 * Camada leve GTM / Meta — dispara no window.dataLayer sem bloquear UI.
 */
export function track(eventName, payload = {}) {
  if (!eventName) return;
  const detail = {
    event: eventName,
    event_name: payload.event_name || "",
    pass_tier: payload.pass_tier || "",
    value: payload.value ?? null,
    promoter_ref: payload.promoter_ref || "",
    ...payload,
  };

  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(detail);
  } catch {
    /* ignore */
  }

  try {
    window.dispatchEvent(new CustomEvent("arena:telemetry", { detail }));
  } catch {
    /* ignore */
  }
}
