const STORAGE_KEY = "store-sync-settings";

export function getStoredSettings() {
  if (typeof window === "undefined") {
    return { apiKey: "", storeDomain: "" };
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return { apiKey: "", storeDomain: "" };
    }

    const parsed = JSON.parse(rawValue);
    return {
      apiKey: parsed?.apiKey || "",
      storeDomain: parsed?.storeDomain || "",
    };
  } catch {
    return { apiKey: "", storeDomain: "" };
  }
}

export function saveStoredSettings(settings) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      apiKey: settings?.apiKey || "",
      storeDomain: settings?.storeDomain || "",
    }),
  );
}

export function normalizeStoreDomain(value) {
  return String(value || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "");
}

export function buildAdminGraphqlUrl(storeDomain) {
  const normalizedDomain = normalizeStoreDomain(storeDomain);
  return `https://${normalizedDomain}/admin/api/2025-10/graphql.json`;
}

export async function callShopifyAdmin({ apiKey, storeDomain, query, variables }) {
  const response = await fetch(buildAdminGraphqlUrl(storeDomain), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": apiKey,
    },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();

  return {
    response,
    payload,
  };
}
