// ─── Core Data Models ─────────────────────────────────────────────
// Designed to be compatible with a future Postgres backend.
// All IDs are strings (UUIDs in production).

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type MovementType =
  | "RECEIPT"
  | "SALE"
  | "ADJUSTMENT"
  | "TRANSFER"
  | "RETURN";

export type AdjustmentReason =
  | "Damaged"
  | "Theft"
  | "Count Correction"
  | "Other";

export type Currency = "SLL" | "USD";
export type PaymentType = "cash" | "orange_money" | "afri_money" | "other_digital";
export type UserRole = string;
export type SaleStatus = "completed" | "standby";
export type ApprovalStatus = "pending" | "approved";
export type TicketStatus = "valid" | "used" | "expired" | "cancelled";
export type TripStatus = "scheduled" | "boarding" | "departed" | "arrived" | "cancelled";
export type TransportType = "passenger" | "vehicle" | "cargo";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  pricingConfig: PricingConfig;
  ticketRules: TicketRules;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PricingConfig {
  defaultCurrency: Currency;
  taxRate: number;
  discountsEnabled: boolean;
}

export interface TicketRules {
  allowRefunds: boolean;
  validityDays: number;
  transferable: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  categoryId: string;
  unit: string;
  qtyOnHand: number;
  reorderPoint: number;
  unitCost: number;
  sellingPrice: number;
  profitPerUnit: number;
  currency: Currency;
  status: StockStatus;
  locationId: string;
  outletId?: string;
  outletName?: string;
  supplierId?: string;
  supplierName?: string;
  supplierPrice?: number;
  createdAt: string;
  updatedAt: string;
  tenantId: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
  updatedAt?: string;
  receiptCount?: number;
  receivedUnits?: number;
  tenantId: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
  updatedAt?: string;
  totalOrders?: number;
  totalSpent?: number;
  lastOrderAt?: string;
  tenantId: string;
}

export interface Location {
  id: string;
  name: string;
  type: "warehouse" | "store" | "transit";
  address: string;
}

export interface Outlet {
  id: string;
  name: string;
  code: string;
  address: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  salesCount?: number;
  totalSalesAmount?: number;
  tenantId: string;
}

export interface AppUser {
  id: string;
  username: string;
  email?: string;
  name: string;
  role: string;
  initials: string;
  outletId?: string;
  outletName?: string;
  isActive: boolean;
  canApprove: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt?: string;
  salesCount?: number;
  salesAmount?: number;
  tenantId: string;
  tokenVersion?: string;
  isNewUser?: boolean;
}

export type SessionUser = {
  id: string;
  username: string;
  email?: string;
  name: string;
  role: string;
  initials: string;
  outletId?: string;
  outletName?: string;
  canApprove: boolean;
  permissions: string[];
  tenantId: string;
  tokenVersion?: string;
  isNewUser?: boolean;
};

export interface StockMovement {
  id: string;
  date: string;
  sku: string;
  productName: string;
  type: MovementType;
  qty: number;
  reference: string;
  recordedBy: string;
  notes?: string;
  tenantId: string;
}

export interface SaleRecord {
  id: string;
  saleNumber: string;
  signature: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  customer?: string;
  paymentType: PaymentType;
  outletId: string;
  outletName: string;
  staffId: string;
  memoNumber?: string;
  status: SaleStatus;
  approvalStatus: ApprovalStatus;
  soldAt: string;
  items: number;
  total: number;
  profit: number;
  soldBy: string;
  dateLabel: string;
  itemsList?: Array<{
    productName: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }>;
  issuedTickets?: Array<{
    id: string;
    ticketNumber: string;
    qrCode: string;
    status: string;
  }>;
  tenantId: string;
}

export interface RecentActivity {
  id: string;
  message: string;
  timestamp: string;
  type: "info" | "warning" | "success" | "error";
}

export interface DashboardSummary {
  totalRevenue: number;
  totalTicketsSold: number;
  totalRevenueMonth: number;
  totalTicketTypes: number;
  totalCapacity: number;
  estimatedRevenueValue: number;
  lowAvailabilityTickets: number;
  // Legacy Inventory fields (keeping for compat)
  totalSalesToday?: number;
  totalSalesWeek?: number;
  totalSalesMonth?: number;
  totalSalesCount?: number;
  totalProfit: number;
  mostSellingProduct?: string;
  salesByStaff?: Array<{ name: string; value: number; count: number }>;
  salesByOutlet?: Array<{ name: string; value: number; count: number }>;
  lowStockItems: number;
  stockValue: number;
  totalProducts: number;
  totalSuppliers: number;
  totalCustomers: number;
  totalOutlets: number;
  totalStaff: number;
  recentSales: Array<{
    id: string;
    saleNumber: string;
    customer: string;
    total: number;
    soldAt: string;
    productName: string;
  }>;
}

export interface WeeklyStockMovement {
  day: string;
  receipts: number;
  sales: number;
  adjustments: number;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  performedBy: string;
  userId?: string;
  details: any;
  ipAddress?: string;
  createdAt: string;
}

export interface PurchaseRecord {
  id: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  totalAmount: number;
  recordedBy: string;
  receivedAt: string;
  status: "completed" | "pending";
  reference: string;
  notes?: string;
  tenantId: string;
}

// ─── Ticketing System Extensions ───────────────────────────────────

export interface TicketType {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: Currency;
  category: string; // e.g., "Resident", "VIP", "Economy"
  transportType?: TransportType;
  tenantId: string;
  isActive: boolean;
  metadata?: any; // Platform specific rules (e.g., "maxWeight" for ferry vehicles)
}

export interface Schedule {
  id: string;
  route: string;
  departureTime: string; // HH:mm
  arrivalTime?: string;
  daysOfWeek: number[]; // 0-6
  vesselId?: string;
  tenantId: string;
}

export interface Trip {
  id: string;
  scheduleId: string;
  vesselName: string;
  departureDate: string; // ISO Date
  departureTime?: string; // HH:mm:ss
  status: TripStatus;
  capacity: number;
  bookedCount: number;
  tenantId: string;
  routeId?: string;
  routeName?: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  totalAmount: number;
  currency: Currency;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus: "unpaid" | "paid" | "refunded";
  paymentType: PaymentType;
  tripId?: string; // Specific to Ferry
  tourDate?: string; // Specific to Tacugama
  createdAt: string;
  tenantId: string;
}

export interface Ticket {
  id: string;
  bookingId: string;
  ticketTypeId: string;
  ticketTypeName: string;
  passengerName?: string;
  passengerId?: string;
  vehicleReg?: string; // Specific to Ferry
  qrCode: string;
  status: TicketStatus;
  scannedAt?: string;
  scannedBy?: string;
  tenantId: string;
}

export interface Vessel {
  id: string;
  name: string;
  capacity: number;
  vehicleCapacity?: number;
  tenantId: string;
}

export interface SystemSettings {
  id: string;
  value: any;
  updatedAt: string;
}

// ─── Tacugama VMS Extensions ────────────────────────────────────────

export interface GuestProfile {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  country: string;
  category: "Tourist" | "Volunteer" | "Researcher" | "School Group" | "Lodge Guest";
  notes?: string;
  tenantId: string;
  createdAt: string;
}

export interface VisitorEntry {
  id: string;
  guestId: string;
  guestName: string;
  saleId?: string;
  saleNumber?: string;
  status: "checked_in" | "checked_out";
  checkInAt: string;
  checkOutAt?: string;
  checkedInBy: string;
  checkedOutBy?: string;
  groupSize: number;
  tenantId: string;
}

