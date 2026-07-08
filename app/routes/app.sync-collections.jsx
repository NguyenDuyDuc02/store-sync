import { useEffect, useState } from "react";
import { Form, useActionData } from "react-router";
import { authenticate } from "../shopify.server";
import {
  callShopifyAdmin,
  getStoredSettings,
  saveStoredSettings,
} from "../utils/storeSyncSettings";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const apiKey = String(formData.get("apiKey") || "");
  const storeDomain = String(formData.get("storeDomain") || "");
  const title = String(formData.get("title") || "");
  const description = String(formData.get("description") || "");

  if (!title || !storeDomain || !apiKey) {
    return {
      ok: false,
      message: "Please provide a collection title, destination store domain, and API key.",
    };
  }

  const mutation = `#graphql
    mutation createCollection($input: CollectionInput!) {
      collectionCreate(input: $input) {
        collection {
          id
          title
          handle
        }
        userErrors {
          field
          message
        }
      }
    }`;

  const { payload } = await callShopifyAdmin({
    apiKey,
    storeDomain,
    query: mutation,
    variables: {
      input: {
        title,
        description,
      },
    },
  });

  const createdCollection = payload?.data?.collectionCreate?.collection;
  const userErrors = payload?.data?.collectionCreate?.userErrors || [];

  if (!createdCollection) {
    return {
      ok: false,
      message: userErrors.map((error) => error.message).join(", ") || "Unable to sync collection.",
    };
  }

  return {
    ok: true,
    message: `Collection synced to ${storeDomain}`,
    collection: createdCollection,
  };
};

export default function SyncCollectionsPage() {
  const actionData = useActionData();
  const [settings, setSettings] = useState(() => getStoredSettings());

  useEffect(() => {
    setSettings(getStoredSettings());
  }, []);

  const handleStorage = (nextSettings) => {
    setSettings(nextSettings);
    saveStoredSettings(nextSettings);
  };

  return (
    <s-page heading="Sync collections">
      <s-section heading="Create a collection on the destination store">
        <s-paragraph>
          The form below sends a collection create request to the destination store using the saved credentials.
        </s-paragraph>
        <Form method="post">
          <s-stack direction="block" gap="base">
            <label>
              <div>Destination store domain</div>
              <input
                name="storeDomain"
                value={settings.storeDomain}
                onChange={(event) =>
                  handleStorage({ ...settings, storeDomain: event.target.value })
                }
                placeholder="example.myshopify.com"
                required
              />
            </label>
            <label>
              <div>API key / access token</div>
              <input
                name="apiKey"
                type="password"
                value={settings.apiKey}
                onChange={(event) =>
                  handleStorage({ ...settings, apiKey: event.target.value })
                }
                placeholder="Shopify access token"
                required
              />
            </label>
            <label>
              <div>Collection title</div>
              <input name="title" placeholder="Summer collection" required />
            </label>
            <label>
              <div>Description</div>
              <textarea name="description" rows="4" />
            </label>
            <button type="submit">Sync collection</button>
          </s-stack>
        </Form>

        {actionData?.message ? <s-paragraph>{actionData.message}</s-paragraph> : null}
        {actionData?.collection ? (
          <s-paragraph>
            Created: <strong>{actionData.collection.title}</strong> ({actionData.collection.handle})
          </s-paragraph>
        ) : null}
      </s-section>
    </s-page>
  );
}
