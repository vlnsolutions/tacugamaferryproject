import { query } from "@/lib/db";
import { ensureDatabaseSetup, t } from "@/lib/server/ticketing-service";

export async function suggestNextSkuData(productName: string, tenantId: string = 'ferry') {
  await ensureDatabaseSetup();

  const firstWord = productName.trim().split(/\s+/)[0];
  if (!firstWord || firstWord.length < 2) {
    return "";
  }

  const prefix = firstWord.slice(0, 3).toUpperCase();
  const result = await query<{ sku: string }>(
    `
      SELECT sku
      FROM ${t('products', tenantId)}
      WHERE sku LIKE $1
      ORDER BY sku DESC;
    `,
    [`${prefix}-%`]
  );

  let maxNum = 0;
  for (const row of result.rows) {
    const parts = row.sku.split("-");
    const lastPart = parts[parts.length - 1];
    const num = parseInt(lastPart, 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  const nextNum = maxNum + 1;
  return `${prefix}-${nextNum.toString().padStart(3, "0")}`;
}

export async function suggestNextSaleNumberData(tenantId: string = 'ferry') {
  try {
    console.log(`[SKU-UTILS] suggestNextSaleNumberData starting for tenant: ${tenantId}...`);
    await ensureDatabaseSetup();
    console.log("[SKU-UTILS] ensureDatabaseSetup completed.");

    const prefix = "SAL";
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
    console.log(`[SKU-UTILS] Generating for prefix: ${prefix}, today: ${today}`);
    
    // Check for sales from today to increment
    const result = await query<{ sale_number: string }>(
      `SELECT sale_number FROM ${t('sales', tenantId)} WHERE sale_number LIKE $1 ORDER BY sold_at DESC LIMIT 50;`,
      [`${prefix}-${today}-%`]
    );
    console.log(`[SKU-UTILS] Found ${result.rows.length} existing sales for today.`);

    if (result.rows.length === 0) {
      const firstNum = `${prefix}-${today}-001`;
      console.log(`[SKU-UTILS] Returning first sale of day: ${firstNum}`);
      return firstNum;
    }

    let maxNum = 0;
    for (const row of result.rows) {
      const parts = row.sale_number.split("-");
      if (parts.length < 3) continue;
      const lastPart = parts[parts.length - 1];
      const num = parseInt(lastPart, 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }

    const nextNum = maxNum + 1;
    const finalNum = `${prefix}-${today}-${nextNum.toString().padStart(3, "0")}`;
    console.log(`[SKU-UTILS] Suggested next number: ${finalNum}`);
    return finalNum;
  } catch (error) {
    console.error("[SKU-UTILS] CRITICAL FAILURE in suggestNextSaleNumberData:", error);
    // Fallback to timestamp-based number to avoid blocking the UI
    const fallback = `SAL-${Date.now()}`;
    console.log(`[SKU-UTILS] Using fallback: ${fallback}`);
    return fallback;
  }
}

export async function suggestNextMemoNumberData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();

  const prefix = "MEM";
  const result = await query<{ memo_number: string }>(
    `
      SELECT memo_number
      FROM ${t('sales', tenantId)}
      WHERE memo_number LIKE $1
      ORDER BY memo_number DESC;
    `,
    [`${prefix}-%`]
  );

  let maxNum = 0;
  for (const row of result.rows) {
    const memo = row.memo_number;
    if (!memo) continue;
    const parts = memo.split("-");
    const lastPart = parts[parts.length - 1];
    const num = parseInt(lastPart, 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  const nextNum = maxNum + 1;
  return `${prefix}-${nextNum.toString().padStart(3, "0")}`;
}

