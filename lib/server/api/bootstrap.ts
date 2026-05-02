import { NextResponse } from "next/server";
import {
  ensureDatabaseSetup,
  getCategoriesData,
  getProductsData,
  getSalesData,
  getStockMovementsData,
} from "@/lib/server/ticketing-service";

export async function POST() {
  try {
    await ensureDatabaseSetup();
    const [categories, products, sales, stockMovements] = await Promise.all([
      getCategoriesData(),
      getProductsData(),
      getSalesData(),
      getStockMovementsData(),
    ]);

    return NextResponse.json({
      ok: true,
      counts: {
        categories: categories.length,
        products: products.length,
        sales: sales.length,
        stockMovements: stockMovements.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Bootstrap failed" },
      { status: 500 }
    );
  }
}
