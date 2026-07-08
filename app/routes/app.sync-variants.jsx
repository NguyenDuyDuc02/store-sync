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
  const productTitle = String(formData.get("productTitle") || "");
  const variantTitle = String(formData.get("variantTitle") || "Default Variant");
  const price = String(formData.get("price") || "0");
  const sku = String(formData.get("sku") || "");

  if (!productTitle || !storeDomain || !apiKey) {
    return {
      ok: false,
      message: "Please provide a product title, destination store domain, and API key.",
    };
  }

  const createProductMutation = `#graphql
    mutation createProductForVariant($product: ProductCreateInput!) {
      productCreate(product: $product) {
        product {
          id
          title
        }
        userErrors {
          field
          message
        }
      }
    }`;

  const { payload: productPayload } = await callShopifyAdmin({
    apiKey,
    storeDomain,
    query: createProductMutation,
    variables: {
      product: {
        title: productTitle,
        variants: [{ title: variantTitle, price, sku }],
      },
    },
  });

  const createdProduct = productPayload?.data?.productCreate?.product;
  const productErrors = productPayload?.data?.productCreate?.userErrors || [];

  if (!createdProduct) {
    return {
      ok: false,
      message: productErrors.map((error) => error.message).join(", ") || "Unable to create product variant payload.",
    };
  }

  return {
    ok: true,
    message: `Variant synced to ${storeDomain}`,
    product: createdProduct,
  };
};

export default function SyncVariantsPage() {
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
    <s-page heading="Sync variants">
      <s-section heading="Create a variant on the destination store">
        <s-paragraph>
          This action creates a product with one initial variant using the destination store credentials.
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
              <input name="productTitle" placeholder="Variant demo product" required />
            </label>
            <label>
              <div>Variant title</div>
              <input name="variantTitle" defaultValue="Default" />
            </label>
            <label>
              <div>Price</div>
              <input name="price" type="number" step="0.01" defaultValue="0" />
            </label>
            <label>
              <div>SKU</div>
              <input name="sku" placeholder="SKU-001" />
            </label>
            <button type="submit">Sync variant</button>
          </s-stack>
        </Form>

        {actionData?.message ? <s-paragraph>{actionData.message}</s-paragraph> : null}
        {actionData?.product ? (
          <s-paragraph>
            Created product: <strong>{actionData.product.title}</strong>
          </s-paragraph>
        ) : null}
      </s-section>
    </s-page>
  );
}
