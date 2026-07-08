import { useEffect, useState } from "react";
import { Form, useActionData, useNavigation } from "react-router";
import { read, utils } from "xlsx";
import { authenticate } from "../shopify.server";
import { parseWorksheetRows, normalizeProductRows } from "../utils/importProducts";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return {
      ok: false,  
      message: "Please choose an Excel or CSV file before importing.",
    };
  }

  const workbook = read(await file.arrayBuffer(), { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  const worksheetRows = utils.sheet_to_json(workbook.Sheets[firstSheetName], {
    header: 1,
    defval: "",
  });
  const parsedRows = parseWorksheetRows({ data: worksheetRows });
  const normalizedProducts = normalizeProductRows(parsedRows);

  if (!normalizedProducts.length) {
    return {
      ok: false,
      message: "The selected file does not contain any product rows.",
    };
  }

  const results = [];
  const errors = [];

  for (const productInput of normalizedProducts) {
    const response = await admin.graphql(
      `#graphql
      mutation createImportedProduct($product: ProductCreateInput!) {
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
      }`,
      {
        variables: {
          product: productInput,
        },
      },
    );
    const responseJson = await response.json();
    const createdProduct = responseJson?.data?.productCreate?.product;
    const userErrors = responseJson?.data?.productCreate?.userErrors || [];

    if (createdProduct) {
      results.push({
        id: createdProduct.id,
        title: createdProduct.title,
        handle: createdProduct.handle,
      });
    } else {
      errors.push({
        title: productInput.title,
        message:
          userErrors.map((error) => error.message).join(", ") ||
          "Unable to create product.",
      });
    }
  }

  return {
    ok: results.length > 0,
    message: `Imported ${results.length} product(s).`,
    imported: results,
    errors,
  };
};

export default function AdditionalPage() {
  const actionData = useActionData();
  const navigation = useNavigation();
  const [selectedFileName, setSelectedFileName] = useState("");
  const isSubmitting = navigation.state === "submitting";

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setSelectedFileName(file ? file.name : "");
  };

  useEffect(() => {
    if (!isSubmitting) {
      return;
    }
  }, [isSubmitting]);

  return (
    <s-page heading="Import Products">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: 24,
          alignItems: "start",
        }}
      >
        <s-section>
          <div
            style={{
              background: "#fff",
              padding: 24,
            }}
          >
            <div style={{ marginBottom: 24 }}>
              <h2
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                Import Products
              </h2>

              <p
                style={{
                  marginTop: 8,
                  color: "#6d7175",
                }}
              >
                Upload an Excel (.xlsx, .xls) or CSV file to create products in
                your Shopify store.
              </p>
            </div>

            <Form method="post" encType="multipart/form-data">
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "2px dashed #c9cccf",
                  borderRadius: 12,
                  padding: "48px 24px",
                  cursor: "pointer",
                  background: "#fafbfb",
                  transition: ".2s",
                }}
              >
                <div
                  style={{
                    fontSize: 48,
                    marginBottom: 20,
                  }}
                >
                  📄
                </div>

                <strong>Select an Excel or CSV file</strong>

                <span
                  style={{
                    color: "#6d7175",
                    marginTop: 8,
                    textAlign: "center",
                  }}
                >
                  Drag & drop your file here or click to browse.
                </span>

                <input
                  type="file"
                  name="file"
                  accept=".xlsx,.xls,.csv"
                  required
                  style={{ display: "none" }}
                  onChange={handleFileChange}
                />

                {selectedFileName ? (
                  <div
                    style={{
                      marginTop: 12,
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "#f6f8f8",
                      color: "#202223",
                      fontSize: 14,
                      width: "100%",
                      textAlign: "center",
                    }}
                  >
                    Selected file: <strong 
                      style={{
                        color: "#008060",
                      }}
                    >{selectedFileName}</strong>
                  </div>
                ) : null}
              </label>

              <div
                style={{
                  marginTop: 24,
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    background: isSubmitting ? "#6b7280" : "#008060",
                    color: "#fff",
                    border: 0,
                    padding: "10px 22px",
                    borderRadius: 8,
                    fontWeight: 600,
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                    opacity: isSubmitting ? 0.8 : 1,
                  }}
                >
                  {isSubmitting ? "Importing..." : "Import Products"}
                </button>
              </div>
            </Form>

            {actionData?.message && (
              <div
                style={{
                  marginTop: 24,
                  padding: 16,
                  borderRadius: 8,
                  background: actionData.ok ? "#e3f1df" : "#fde9e8",
                  color: actionData.ok ? "#0c5132" : "#8a1f17",
                }}
              >
                {actionData.message}
              </div>
            )}

            {actionData?.imported?.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h3>Imported Products</h3>

                <div
                  style={{
                    border: "1px solid #e1e3e5",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {actionData.imported.map((product) => (
                    <div
                      key={product.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: 12,
                        borderBottom: "1px solid #f1f1f1",
                      }}
                    >
                      <strong>{product.title}</strong>

                      <span style={{ color: "#6d7175" }}>{product.handle}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {actionData?.errors?.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h3>Import Errors</h3>

                <div
                  style={{
                    border: "1px solid #ffc9c9",
                    borderRadius: 8,
                    overflow: "hidden",
                  }}
                >
                  {actionData.errors.map((error) => (
                    <div
                      key={`${error.title}-${error.message}`}
                      style={{
                        padding: 12,
                        borderBottom: "1px solid #ffe3e3",
                      }}
                    >
                      <strong>{error.title}</strong>

                      <div style={{ color: "#c92a2a", marginTop: 4 }}>
                        {error.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </s-section>

        <s-section>
          <div
            style={{
              background: "#fff",
              padding: 24,
            }}
          >
            <h3>Template</h3>

            <p style={{ color: "#6d7175" }}>
              Your spreadsheet should contain columns such as:
            </p>

            <ul>
              <li>title</li>
              <li>description</li>
              <li>price</li>
              <li>sku</li>
              <li>vendor</li>
              <li>productType</li>
              <li>tags</li>
              <li>barcode</li>
            </ul>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginTop: 16,
              }}
            >
              <a
                href="/product-import-template.xlsx"
                target="_blank"
                style={{
                  textDecoration: "none",
                  color: "#008060",
                  fontWeight: 600,
                }}
              >
                ⬇ Download Excel Template (.xlsx)
              </a>
              {/* <a
                href="/product-import-template.csv"
                target="_blank"
                style={{
                  textDecoration: "none",
                  color: "#008060",
                  fontWeight: 600,
                }}
              >
                ⬇ Download CSV Template
              </a> */}
            </div>
          </div>
        </s-section>
      </div>
    </s-page>
  );
}
