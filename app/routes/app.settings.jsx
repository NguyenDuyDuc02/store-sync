import { useEffect, useState } from "react";
import { getStoredSettings, saveStoredSettings } from "../utils/storeSyncSettings";

export default function SettingsPage() {
  const [settings, setSettings] = useState(() => getStoredSettings());
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSettings(getStoredSettings());
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    saveStoredSettings(settings);

    setMessage("✅ Settings saved successfully.");

    setTimeout(() => {
      setMessage("");
    }, 3000);
  };

  return (
    <s-page heading="Store Sync Settings">
      <s-section>
        <div
          style={{ padding: "24px"}}
        >
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ margin: 0 }}>Destination Store</h2>

            <p style={{ color: "#6d7175", marginTop: 8 }}>
              Configure the Shopify store that will receive synchronized
              products, collections and metaobjects.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: "grid",
                gap: 20,
              }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: 8,
                    fontWeight: 600,
                  }}
                >
                  Store Domain
                </label>

                <input
                  name="storeDomain"
                  value={settings.storeDomain}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      storeDomain: e.target.value,
                    })
                  }
                  placeholder="example.myshopify.com"
                  required
                  style={{
                    width: "90%",
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #c9cccf",
                    fontSize: 14,
                  }}
                />

                <div
                  style={{
                    marginTop: 6,
                    color: "#6d7175",
                    fontSize: 13,
                  }}
                >
                  Example: store-name.myshopify.com
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: 8,
                    fontWeight: 600,
                  }}
                >
                  Admin API Access Token
                </label>

                <input
                  name="apiKey"
                  type="password"
                  value={settings.apiKey}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      apiKey: e.target.value,
                    })
                  }
                  placeholder="shpat_xxxxxxxxxxxxxxxxx"
                  required
                  style={{
                    width: "90%",
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #c9cccf",
                    fontSize: 14,
                  }}
                />

                <div
                  style={{
                    marginTop: 6,
                    color: "#6d7175",
                    fontSize: 13,
                  }}
                >
                  This token is used to access the destination store Admin API.
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  width: "93%",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 10,
                }}
              >
                <div
                  style={{
                    color: "#008060",
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  {message}
                </div>

                <button
                  type="submit"
                  style={{
                    background: "#008060",
                    color: "#fff",
                    border: 0,
                    borderRadius: 8,
                    padding: "10px 22px",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Save Settings
                </button>
              </div>
            </div>
          </form>
        </div>
      </s-section>
    </s-page>
  );
}