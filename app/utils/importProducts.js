function normalizeHeader(header) {
  return String(header || "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-_]+/g, "");
}

function pickValue(row, candidates) {
  const normalizedLookup = Object.entries(row || {}).reduce((acc, [key, value]) => {
    acc[normalizeHeader(key)] = value;
    return acc;
  }, {});

  for (const candidate of candidates) {
    const normalizedCandidate = normalizeHeader(candidate);
    const value = normalizedLookup[normalizedCandidate];
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }

    const directValue = row?.[candidate];
    if (directValue !== undefined && directValue !== null && directValue !== "") {
      return directValue;
    }
  }
  return "";
}

function parseWorksheetRows(worksheet) {
  const rows = worksheet?.data || [];
  if (!rows.length) return [];

  const [headerRow, ...dataRows] = rows;
  const headers = (headerRow || []).map((cell) => normalizeHeader(cell));

  return dataRows
    .filter((row) => row.some((cell) => String(cell || "").trim()))
    .map((row) => {
      const entry = {};
      headers.forEach((header, index) => {
        entry[header] = row[index] ?? "";
      });
      return entry;
    });
}

function normalizeProductRows(rows) {
  return rows
    .filter((row) => pickValue(row, ["title", "producttitle", "name"]))
    .map((row) => {
      const title = pickValue(row, ["title", "producttitle", "name"]) || "Untitled product";
      const description = pickValue(row, ["description", "bodyhtml", "body_html", "body"]);
      const vendor = pickValue(row, ["vendor", "supplier"]);
      const productType = pickValue(row, ["producttype", "product_type", "type"]);
      const tags = pickValue(row, ["tags"]);
      const handle = pickValue(row, ["handle"]);

      return {
        title,
        bodyHtml: description,
        vendor,
        productType,
        tags,
        handle,
        variants: [
          {
            price: pickValue(row, ["price"]),
            sku: pickValue(row, ["sku"]),
            barcode: pickValue(row, ["barcode"]),
          },
        ],
      };
    });
}

export { parseWorksheetRows, normalizeProductRows };
