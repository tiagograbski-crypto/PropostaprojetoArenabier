const STORAGE_KEY = "arena1973_promoter_ref";

export function capturePromoterRef(param = "ref") {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(param);
    if (fromUrl && fromUrl.trim()) {
      const clean = fromUrl.trim().slice(0, 80);
      sessionStorage.setItem(STORAGE_KEY, clean);
      return clean;
    }
  } catch {
    /* ignore */
  }
  return readPromoterRef() || "";
}

export function readPromoterRef() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function withPromoterRef(url, param = "ref") {
  const ref = readPromoterRef();
  if (!ref) return url;
  try {
    const next = new URL(url, window.location.origin);
    if (!next.searchParams.get(param)) next.searchParams.set(param, ref);
    return next.href;
  } catch {
    return url;
  }
}

export function currentShareUrl(param = "ref") {
  return withPromoterRef(window.location.href, param);
}
