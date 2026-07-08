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
  const price = String(formData.get("price") || "0");
  const description = String(formData.get("description") || "");

  if (!title || !storeDomain || !apiKey) {
    return {
      ok: false,
      message: "Please provide a product title, destination store domain, and API key.",
    };
  }

  const mutation = `#graphql
    mutation createProduct($product: ProductCreateInput!) {
      productCreate(product: $product) {
        product {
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
      product: {
        title,
        bodyHtml: description,
        variants: [{ price }],
      },
    },
  });

  const createdProduct = payload?.data?.productCreate?.product;
  const userErrors = payload?.data?.productCreate?.userErrors || [];

  if (!createdProduct) {
    return {
      ok: false,
      message: userErrors.map((error) => error.message).join(", ") || "Unable to sync product.",
    };
  }

  return {
    ok: true,
    message: `Product synced to ${storeDomain}`,
    product: createdProduct,
  };
};

export default function SyncProductsPage() {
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
    <s-page heading="Sync products">
      <s-section heading="Create a product on the destination store">
        <s-paragraph>
          Use the saved destination store settings to create a product remotely.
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
              <div>Product title</div>
              <input name="title" placeholder="New imported product" required />
            </label>
            <label>
              <div>Price</div>
              <input name="price" type="number" step="0.01" defaultValue="0" />
            </label>
            <label>
              <div>Description</div>
              <textarea name="description" rows="4" />
            </label>
            <button type="submit">Sync product</button>
          </s-stack>
        </Form>

        {actionData?.message ? <s-paragraph>{actionData.message}</s-paragraph> : null}
        {actionData?.product ? (
          <s-paragraph>
            Created: <strong>{actionData.product.title}</strong> ({actionData.product.handle})
          </s-paragraph>
        ) : null}
      </s-section>
    </s-page>
  );
}
