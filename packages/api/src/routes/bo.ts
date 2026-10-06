/**
 * Backoffice API routes (/bo/api/*)
 * Phase 3: BO auth + endpoints
 */
import { Hono } from "hono";
import { boAuthMiddleware } from "../middleware/bo-auth";
import { getBoMe } from "../handlers/bo-me";
import {
  getBoProductsList,
  getBoProductDetail,
  patchBoProduct,
  postBoProductArchive,
  postBoProductUnarchive,
  postBoProductsBulk,
  getBoProductsSummary,
  getBoProductsExportCsv,
  postBoProductImagesUpload,
  patchBoProductImage,
  deleteBoProductImage,
  getBoProductImageFile,
} from "../handlers/bo-products";
import {
  getBoDiscountsSummary,
  getBoFinanceSummary,
  getBoFinanceVatSummary,
  getBoFinanceLedgerSummary,
  getBoFinanceVatExportCsv,
} from "../handlers/bo-finance";
import {
  getBoCustomersList,
  getBoCustomerDetail,
  getBoCustomersSummary,
} from "../handlers/bo-customers";
import {
  getBoOrdersList,
  getBoOrderDetail,
  patchBoOrder,
  getBoOrdersSummary,
  getBoOrdersExportCsv,
  postBoOrdersBulkStatus,
  getBoOrdersReceivables,
  getBoOrderUblExport,
  getBoOrderDocuments,
  postBoOrderDocumentUpload,
  getBoOrderDocumentFile,
} from "../handlers/bo-orders";
import { getBoDashboardRecentOrders, getBoDashboardRecentActivity } from "../handlers/bo-dashboard";
import {
  getBoInventoryLookup,
  getBoInventoryLevels,
  getBoInventoryMovements,
  getBoInventoryMovementDetail,
  getBoInventorySummary,
  getBoInventoryLevelsExportCsv,
  getBoInventoryMovementsExportCsv,
  getBoInventoryLabelsPdf,
  postBoInventoryMovementCreate,
} from "../handlers/bo-inventory";
import {
  getBoMetricsNetSales,
  getBoMetricsNetSalesWeekCompare,
  getBoMetricsOrdersFulfilledWeekCompare,
  getBoMetricsVisitorsWeekCompare,
  getBoMetricsVisitorsRangeCompare,
  getBoMetricsRevenueAnalytics,
  getBoAnalyticsFeed,
} from "../handlers/bo-metrics";
import {
  getBoRegions,
  getBoCompanySettings,
  patchBoCompanySettings,
  getBoStorefrontCopy,
  patchBoStorefrontCopy,
} from "../handlers/bo-settings";
import { postBoDeleteTestOrders } from "../handlers/bo-maintenance";
import { getBoEasterCopy, patchBoEasterCopy } from "../handlers/bo-easter-copy";
import { getBoEasterSplash, patchBoEasterSplash } from "../handlers/bo-easter-splash";
import {
  getBoTagsList,
  postBoTagCreate,
  getBoTagDetail,
  patchBoTag,
  deleteBoTag,
} from "../handlers/bo-tags";
import { getBoAuditLog } from "../handlers/bo-audit";
import {
  getBoStaffList,
  postBoStaffInvite,
  patchBoStaff,
  postBoStaffChangePassword,
} from "../handlers/bo-staff";
import {
  getBoPurchasesList,
  postBoPurchaseCreate,
  getBoPurchaseDetail,
  patchBoPurchase,
  getBoPurchaseDocuments,
  postBoPurchaseDocumentUpload,
  getBoPurchaseDocumentFile,
} from "../handlers/bo-purchases";
import {
  getBoPayrollEmployees,
  postBoPayrollEmployeeCreate,
  getBoPayrollPayments,
  postBoPayrollPaymentCreate,
  getBoPayrollPaymentDocuments,
  postBoPayrollPaymentDocumentUpload,
  getBoPayrollPaymentDocumentFile,
} from "../handlers/bo-payroll";
import { getBoTaxCalendar } from "../handlers/bo-tax";
import { getBoDocumentsList } from "../handlers/bo-documents";
import {
  getBoPromotionsList,
  getBoPromotionDetail,
  postBoPromotionCreate,
  patchBoPromotion,
  deleteBoPromotion,
} from "../handlers/bo-promotions";
import {
  getBoSiteImagesList,
  postBoSiteImageUpload,
  patchBoSiteImage,
  deleteBoSiteImage,
} from "../handlers/bo-site-images";
import {
  getBoStoriesBlocks,
  postBoStoriesBlock,
  patchBoStoriesBlock,
  deleteBoStoriesBlock,
} from "../handlers/bo-stories-blocks";
import {
  getBoTimeEntriesList,
  getBoTimeEntryDetail,
  patchBoTimeEntry,
  deleteBoTimeEntry,
  postBoTimeEntryCreate,
  getBoTimeEntriesExportCsv,
  getBoMileageEntriesList,
  getBoMileageEntryDetail,
  patchBoMileageEntry,
  deleteBoMileageEntry,
  postBoMileageEntryCreate,
  getBoMileageEntriesExportCsv,
  getBoBankTransactionsList,
  getBoBankTransactionDetail,
  patchBoBankTransaction,
  postBoBankTransactionsImport,
} from "../handlers/bo-deductions";
import type { Env } from "../env";

export const boApiRoutes = new Hono<{ Bindings: Env }>();

boApiRoutes.use("*", boAuthMiddleware);

boApiRoutes.get("/", (c) =>
  c.json({
    name: "hi-seas-lures-api",
    version: "0.1.0",
    docs: "/bo/api/",
  })
);

boApiRoutes.get("/me", getBoMe);

// Products
boApiRoutes.get("/products", getBoProductsList);
boApiRoutes.get("/products/export.csv", getBoProductsExportCsv);
boApiRoutes.post("/products/bulk", postBoProductsBulk);
boApiRoutes.get("/products/:id", getBoProductDetail);
boApiRoutes.post("/products/:id/images", postBoProductImagesUpload);
boApiRoutes.get("/products/:id/images/:imageId/file", getBoProductImageFile);
boApiRoutes.patch("/products/:id/images/:imageId", patchBoProductImage);
boApiRoutes.delete("/products/:id/images/:imageId", deleteBoProductImage);
boApiRoutes.patch("/products/:id", patchBoProduct);
boApiRoutes.post("/products/:id/archive", postBoProductArchive);
boApiRoutes.post("/products/:id/unarchive", postBoProductUnarchive);
boApiRoutes.get("/pages/products/summary", getBoProductsSummary);

// Orders
boApiRoutes.get("/orders", getBoOrdersList);
boApiRoutes.get("/orders/export.csv", getBoOrdersExportCsv);
boApiRoutes.post("/orders/bulk-status", postBoOrdersBulkStatus);
boApiRoutes.get("/orders/receivables", getBoOrdersReceivables);
boApiRoutes.get("/orders/:id", getBoOrderDetail);
boApiRoutes.get("/orders/:id/ubl.xml", getBoOrderUblExport);
boApiRoutes.get("/orders/:id/documents", getBoOrderDocuments);
boApiRoutes.get("/orders/:id/documents/:docId/file", getBoOrderDocumentFile);
boApiRoutes.post("/orders/:id/documents/upload", postBoOrderDocumentUpload);
boApiRoutes.patch("/orders/:id", patchBoOrder);
boApiRoutes.get("/pages/orders/summary", getBoOrdersSummary);
boApiRoutes.get("/pages/dashboard/recent-orders", getBoDashboardRecentOrders);
boApiRoutes.get("/pages/dashboard/recent-activity", getBoDashboardRecentActivity);
boApiRoutes.get("/metrics/net-sales", getBoMetricsNetSales);
boApiRoutes.get("/metrics/net-sales-week-compare", getBoMetricsNetSalesWeekCompare);
boApiRoutes.get("/metrics/orders-fulfilled-week-compare", getBoMetricsOrdersFulfilledWeekCompare);
boApiRoutes.get("/metrics/visitors-week-compare", getBoMetricsVisitorsWeekCompare);
boApiRoutes.get("/metrics/visitors-range-compare", getBoMetricsVisitorsRangeCompare);
boApiRoutes.get("/metrics/revenue-analytics", getBoMetricsRevenueAnalytics);
boApiRoutes.get("/analytics/feed", getBoAnalyticsFeed);
boApiRoutes.get("/pages/discounts/summary", getBoDiscountsSummary);
boApiRoutes.get("/promotions", getBoPromotionsList);
boApiRoutes.post("/promotions", postBoPromotionCreate);
boApiRoutes.get("/promotions/:id", getBoPromotionDetail);
boApiRoutes.patch("/promotions/:id", patchBoPromotion);
boApiRoutes.delete("/promotions/:id", deleteBoPromotion);
boApiRoutes.get("/pages/finance/summary", getBoFinanceSummary);
boApiRoutes.get("/pages/finance/vat-summary", getBoFinanceVatSummary);
boApiRoutes.get("/pages/finance/ledger-summary", getBoFinanceLedgerSummary);
boApiRoutes.get("/pages/finance/vat-export.csv", getBoFinanceVatExportCsv);
boApiRoutes.get("/inventory/lookup", getBoInventoryLookup);
boApiRoutes.get("/inventory/levels", getBoInventoryLevels);
boApiRoutes.get("/inventory/levels/export.csv", getBoInventoryLevelsExportCsv);
boApiRoutes.get("/inventory/movements", getBoInventoryMovements);
boApiRoutes.post("/inventory/movements", postBoInventoryMovementCreate);
boApiRoutes.get("/inventory/movements/export.csv", getBoInventoryMovementsExportCsv);
boApiRoutes.get("/inventory/movements/:movementId", getBoInventoryMovementDetail);
boApiRoutes.get("/inventory/summary", getBoInventorySummary);
boApiRoutes.get("/inventory/labels.pdf", getBoInventoryLabelsPdf);
boApiRoutes.get("/customers", getBoCustomersList);
boApiRoutes.get("/customers/:email_key", getBoCustomerDetail);
boApiRoutes.get("/pages/customers/summary", getBoCustomersSummary);

// Settings, Staff, Tags, Audit
boApiRoutes.get("/regions", getBoRegions);
boApiRoutes.get("/settings/company", getBoCompanySettings);
boApiRoutes.patch("/settings/company", patchBoCompanySettings);
boApiRoutes.get("/storefront-copy", getBoStorefrontCopy);
boApiRoutes.patch("/storefront-copy", patchBoStorefrontCopy);
boApiRoutes.get("/easter-copy", getBoEasterCopy);
boApiRoutes.patch("/easter-copy", patchBoEasterCopy);
boApiRoutes.get("/easter-splash", getBoEasterSplash);
boApiRoutes.patch("/easter-splash", patchBoEasterSplash);
boApiRoutes.post("/maintenance/delete-test-orders", postBoDeleteTestOrders);

// Site images (hero, logo, trustbar, etc.)
boApiRoutes.get("/site-images", getBoSiteImagesList);
boApiRoutes.post("/site-images/:slot", postBoSiteImageUpload);
boApiRoutes.patch("/site-images/:slot", patchBoSiteImage);
boApiRoutes.delete("/site-images/:slot", deleteBoSiteImage);

// Stories page content blocks
boApiRoutes.get("/stories-blocks", getBoStoriesBlocks);
boApiRoutes.post("/stories-blocks", postBoStoriesBlock);
boApiRoutes.patch("/stories-blocks/:id", patchBoStoriesBlock);
boApiRoutes.delete("/stories-blocks/:id", deleteBoStoriesBlock);

boApiRoutes.get("/audit-log", getBoAuditLog);
boApiRoutes.get("/staff", getBoStaffList);
boApiRoutes.post("/staff/invite", postBoStaffInvite);
boApiRoutes.post("/staff/change-password", postBoStaffChangePassword);
boApiRoutes.patch("/staff/:id", patchBoStaff);
boApiRoutes.get("/tags", getBoTagsList);
boApiRoutes.post("/tags", postBoTagCreate);
boApiRoutes.get("/tags/:id", getBoTagDetail);
boApiRoutes.patch("/tags/:id", patchBoTag);
boApiRoutes.delete("/tags/:id", deleteBoTag);

// Purchases
boApiRoutes.get("/purchases", getBoPurchasesList);
boApiRoutes.post("/purchases", postBoPurchaseCreate);
boApiRoutes.get("/purchases/:id", getBoPurchaseDetail);
boApiRoutes.patch("/purchases/:id", patchBoPurchase);
boApiRoutes.get("/purchases/:id/documents", getBoPurchaseDocuments);
boApiRoutes.post("/purchases/:id/documents/upload", postBoPurchaseDocumentUpload);
boApiRoutes.get("/purchases/:id/documents/:docId/file", getBoPurchaseDocumentFile);

// Payroll
boApiRoutes.get("/payroll/employees", getBoPayrollEmployees);
boApiRoutes.post("/payroll/employees/create", postBoPayrollEmployeeCreate);
boApiRoutes.get("/payroll/payments", getBoPayrollPayments);
boApiRoutes.post("/payroll/payments/create", postBoPayrollPaymentCreate);
boApiRoutes.get("/payroll/payments/:id/documents", getBoPayrollPaymentDocuments);
boApiRoutes.post("/payroll/payments/:id/documents/upload", postBoPayrollPaymentDocumentUpload);
boApiRoutes.get("/payroll/payments/:id/documents/:docId/file", getBoPayrollPaymentDocumentFile);
boApiRoutes.get("/pages/tax/calendar", getBoTaxCalendar);
boApiRoutes.get("/documents", getBoDocumentsList);

// Deductions (time & mileage)
boApiRoutes.get("/deductions/time", getBoTimeEntriesList);
boApiRoutes.get("/deductions/time/export.csv", getBoTimeEntriesExportCsv);
boApiRoutes.post("/deductions/time/create", postBoTimeEntryCreate);
boApiRoutes.get("/deductions/time/:entry_id", getBoTimeEntryDetail);
boApiRoutes.patch("/deductions/time/:entry_id", patchBoTimeEntry);
boApiRoutes.delete("/deductions/time/:entry_id", deleteBoTimeEntry);
boApiRoutes.get("/deductions/mileage", getBoMileageEntriesList);
boApiRoutes.get("/deductions/mileage/export.csv", getBoMileageEntriesExportCsv);
boApiRoutes.post("/deductions/mileage/create", postBoMileageEntryCreate);
boApiRoutes.get("/deductions/mileage/:entry_id", getBoMileageEntryDetail);
boApiRoutes.patch("/deductions/mileage/:entry_id", patchBoMileageEntry);
boApiRoutes.delete("/deductions/mileage/:entry_id", deleteBoMileageEntry);

// Bank transactions
boApiRoutes.get("/bank/transactions", getBoBankTransactionsList);
boApiRoutes.post("/bank/transactions/import", postBoBankTransactionsImport);
boApiRoutes.get("/bank/transactions/:transaction_id", getBoBankTransactionDetail);
boApiRoutes.patch("/bank/transactions/:transaction_id", patchBoBankTransaction);
