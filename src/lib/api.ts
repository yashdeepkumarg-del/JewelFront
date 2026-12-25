export interface AuthUser {
  id: string;
  storeId: string;
  fullName: string;
  email: string;
  role: string;
  branchIds: string[];
  permissions: string[];
}

export interface MetalRate {
  id: string;
  branchId: string;
  branchName: string;
  metalType: "Gold" | "Silver" | "Platinum";
  purity: string;
  ratePerGram: number;
  effectiveFromUtc: string;
  isCurrent: boolean;
}

export interface StorageLocation {
  id: string;
  branchId: string;
  code: string;
  name: string;
  type: "Vault" | "Counter" | "Tray";
  pieceCount: number;
}

export interface PriceBreakdown {
  grossWeightGrams: number;
  stoneWeightGrams: number;
  netWeightGrams: number;
  ratePerGram: number;
  metalValue: number;
  makingCharge: number;
  stoneValuation: number;
  discountAmount: number;
  taxableAmount: number;
  gstPercent: number;
  gstAmount: number;
  lineTotal: number;
}

export interface JewelPiece {
  id: string;
  designId: string;
  designName: string;
  categoryName: string;
  branchId: string;
  storageLocationId: string;
  locationCode: string;
  locationName: string;
  tagCode: string;
  rfidEpc: string;
  huidCode?: string;
  metalType: "Gold" | "Silver" | "Platinum";
  purity: string;
  grossWeightGrams: number;
  stoneWeightGrams: number;
  netWeightGrams: number;
  makingChargeType: "Percent" | "PerGram" | "Flat";
  makingChargeValue: number;
  stoneValuation: number;
  status: string;
  lastSeenAtUtc?: string;
  estimatedPrice?: PriceBreakdown;
}

export interface AuditSessionSummary {
  id: string;
  branchId: string;
  locationCode?: string;
  deviceId: string;
  startedAtUtc: string;
  status: string;
  totalExpected: number;
  totalScanned: number;
  totalMatched: number;
  totalMissing: number;
  totalMisplaced: number;
  totalSoldWarnings: number;
}

export interface Branch {
  id: string;
  storeId: string;
  code: string;
  name: string;
  city?: string;
}

export interface JewelDesign {
  id: string;
  categoryId: string;
  categoryName: string;
  styleCode: string;
  name: string;
  hsnCode: string;
  metalType: "Gold" | "Silver" | "Platinum";
  defaultPurity: string;
}

export interface CheckEpcResponse {
  rfidEpc: string;
  isAvailable: boolean;
  pieceId?: string;
  assignedTagCode?: string;
  assignedDesignName?: string;
  status?: string;
  locationCode?: string;
}

export interface CustodyLog {
  id: string;
  pieceId: string;
  fromLocationCode?: string;
  toLocationCode?: string;
  action: string;
  performedByUserId: string;
  deviceId?: string;
  notes?: string;
  occurredAtUtc: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  panNumber?: string;
  address?: string;
}

export interface InvoiceSummary {
  id: string;
  branchId: string;
  customerId: string;
  customerName: string;
  invoiceNumber: string;
  invoiceDateUtc: string;
  status: string;
  itemCount: number;
  subtotalAmount: number;
  discountAmount: number;
  gstAmount: number;
  grossTotalAmount: number;
  oldGoldCreditAmount: number;
  netPayableAmount: number;
}

export interface InvoiceDetail {
  summary: InvoiceSummary;
  remarks?: string;
  items: {
    id: string;
    pieceId: string;
    tagCodeSnapshot: string;
    rfidEpcSnapshot: string;
    grossWeightGrams: number;
    stoneWeightGrams: number;
    netWeightGrams: number;
    metalRateAtSale: number;
    metalValue: number;
    makingCharged: number;
    stoneValuation: number;
    discountAmount: number;
    gstPercent: number;
    gstAmount: number;
    lineTotal: number;
    itemRemark?: string;
  }[];
  oldGoldExchanges: {
    id: string;
    metalType: string;
    grossWeightGrams: number;
    purityPercent: number;
    netWeightGrams: number;
    exchangeRatePerGram: number;
    evaluatedAmount: number;
    notes?: string;
  }[];
  payments: {
    id: string;
    method: string;
    amount: number;
    referenceNumber?: string;
  }[];
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  isKarigar: boolean;
}

export interface CustomRepairJob {
  id: string;
  branchId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  karigarSupplierId?: string;
  karigarName?: string;
  jobNumber: string;
  jobType: "CustomOrder" | "Repair" | "Resizing" | "Polishing";
  description: string;
  estimatedWeightGrams: number;
  purity: string;
  advancePaid: number;
  status: "Received" | "AssignedToKarigar" | "InProgress" | "Ready" | "Delivered" | "Cancelled";
  dueDateUtc?: string;
  createdAtUtc: string;
}

const TOKEN_KEY = "jf_access_token";
const USER_KEY = "jf_user";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

export function saveSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`/api/proxy/${path.replace(/^\/+/, "")}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(body.message ?? `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}
