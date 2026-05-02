import { randomUUID } from "crypto";
import { type PoolClient } from "pg";

import { db, query } from "@/lib/db";
import type { AppUser, ApprovalStatus, Customer, Outlet, PaymentType, Product, SaleRecord, SaleStatus, StockMovement, Supplier, UserRole, WeeklyStockMovement } from "@/lib/types";
import { getAdminUser } from "@/lib/server/auth";

type CategorySeed = {
  id: string;
  name: string;
  description: string;
  color: string;
};

// ... (Rest of the file will be maintained by replacing everything up to 1995)
