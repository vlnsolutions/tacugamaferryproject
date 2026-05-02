"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Boxes,
  PackagePlus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExportMenuButton } from "@/components/export-menu-button";
import { ActionIconButtons, DeleteRecordDialog, RecordDialog, type RecordField } from "@/components/record-actions";
import { PageIntro, MetricGrid, MetricCard, SurfacePanel, SurfaceHeader, InfoChip } from "@/components/page-system";
import { deleteProduct as apiDeleteProduct, fetchCategories, fetchOutlets, fetchProducts, fetchSuppliers, updateProduct as apiUpdateProduct } from "@/lib/client/ticketing-api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddProductModal } from "@/components/products/add-product-modal";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { exportRowsToPdf } from "@/lib/export-utils";
import { useTenant } from "@/hooks/use-tenant";

function formatMoney(value: number, currency: Product["currency"]) {
  if (currency === "USD") {
    return `$${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return `SLE. ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getProductAccent(category: string) {
  const alt = category === "Furniture" || category === "Stationery";
  return {
    icon: alt ? "bg-secondary text-secondary-foreground" : "bg-primary/10 text-primary",
    badge: alt ? "bg-secondary text-secondary-foreground" : "bg-primary/10 text-primary",
  };
}

function getStatusClasses(status: Product["status"]) {
  if (status === "in_stock") return "bg-blue-50 text-[#3b82f6] border border-blue-100";
  if (status === "low_stock") return "bg-amber-50 text-[#f59e0b] border border-amber-100";
  return "bg-red-50 text-[#ef4444] border border-red-100";
}

function getStatusLabel(status: Product["status"]) {
  if (status === "in_stock") return "Operational";
  if (status === "low_stock") return "Limited";
  return "Closed";
}

function getCategoryClasses(category: string) {
  return "bg-slate-50 text-slate-500 border border-slate-100";
}

export function ProductsPage() {
  return (
    <Suspense fallback={<div>Loading Products...</div>}>
      <ProductsPageContent />
    </Suspense>
  );
}

function ProductsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { activeTenant } = useTenant();
  const initialCategory = searchParams.get("category") || "all";

  const [productRows, setProductRows] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<{ id: string; name: string }[]>([]);
  const [dbOutlets, setDbOutlets] = useState<{ id: string; name: string }[]>([]);
  const [dbSuppliers, setDbSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [outletFilter, setOutletFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productDraft, setProductDraft] = useState<Product | null>(null);
  const [productDialogMode, setProductDialogMode] = useState<"view" | "edit" | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [products, categories, outlets, suppliers] = await Promise.all([
          fetchProducts(activeTenant?.id),
          fetchCategories(activeTenant?.id),
          fetchOutlets(activeTenant?.id),
          fetchSuppliers(activeTenant?.id)
        ]);
        
        if (!cancelled) {
          setProductRows(products);
          setDbCategories(categories);
          setDbOutlets(outlets);
          setDbSuppliers(suppliers);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Failed to load page data.");
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [activeTenant]);

  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat) {
      setCategoryFilter(cat);
    }
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    let items = [...productRows];

    if (search) {
      const query = search.toLowerCase();
      items = items.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query)
      );
    }

    if (categoryFilter !== "all") {
      items = items.filter((product) => product.category === categoryFilter);
    }

    if (outletFilter !== "all") {
      items = items.filter((product) => product.outletId === outletFilter);
    }

    if (statusFilter !== "all") {
      items = items.filter((product) => product.status === statusFilter);
    }

    return items.sort((left, right) => left.name.localeCompare(right.name));
  }, [categoryFilter, productRows, search, statusFilter]);

  const metrics = useMemo(() => {
    const totalProducts = filteredProducts.length;
    const inStock = filteredProducts.filter((product) => product.status === "in_stock").length;
    const lowStock = filteredProducts.filter((product) => product.status === "low_stock").length;
    const inventoryValue = filteredProducts.reduce(
      (sum, product) => sum + product.unitCost * product.qtyOnHand,
      0
    );
    const totalProfitPotential = filteredProducts.reduce(
      (sum, product) => sum + product.profitPerUnit * product.qtyOnHand,
      0
    );

    return {
      totalProducts,
      inStock,
      lowStock,
      inventoryValue,
      totalProfitPotential,
    };
  }, [filteredProducts]);

  const summaryCards = [
    {
      label: "Ticket Types",
      value: `${metrics.totalProducts}`,
      footer: "Registry of services & tickets",
      tone: "blue" as const,
      icon: Boxes,
    },
    {
      label: "Operational Value",
      value: `SLE. ${metrics.inventoryValue.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      footer: "Estimated total asset value",
      tone: "purple" as const,
      icon: ShoppingBag,
    },
    {
      label: "Active Tickets",
      value: `${metrics.inStock}`,
      footer: "Services with healthy capacity",
      tone: "green" as const,
      icon: PackagePlus,
    },
    {
      label: "Operational Alert",
      value: `${metrics.lowStock}`,
      footer: "Services requiring urgent attention",
      tone: metrics.lowStock > 0 ? ("red" as const) : ("amber" as const),
      icon: AlertTriangle,
    },
    {
      label: "Revenue Potential",
      value: `SLE. ${metrics.totalProfitPotential.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      footer: "Total margin on current registry",
      tone: "amber" as const,
      icon: TrendingUp,
    },
  ] as const;

  const activeFiltersCount = [search, categoryFilter !== "all", statusFilter !== "all"].filter(Boolean).length;
  const categoryOptions = useMemo(() => {
    const fromDb = dbCategories.map((c) => c.name);
    const fromProducts = Array.from(new Set(productRows.map((product) => product.category)));
    return Array.from(new Set([...fromDb, ...fromProducts])).sort();
  }, [dbCategories, productRows]);

  const exportColumns = [
    { key: "product", label: "Product" },
    { key: "sku", label: "SKU" },
    { key: "category", label: "Category" },
    { key: "outlet", label: "Outlet" },
    { key: "costPrice", label: "Cost Price" },
    { key: "sellPrice", label: "Sell Price" },
    { key: "profitPerUnit", label: "Profit / Unit" },
    { key: "quantity", label: "Quantity" },
    { key: "status", label: "Status" },
  ];

  const exportRows = filteredProducts.map((product) => ({
    product: product.name,
    sku: product.sku,
    category: product.category,
    outlet: product.outletName || "Not assigned",
    costPrice: formatMoney(product.unitCost, product.currency),
    sellPrice: formatMoney(product.sellingPrice, product.currency),
    profitPerUnit: formatMoney(product.profitPerUnit, product.currency),
    quantity: product.qtyOnHand,
    status: getStatusLabel(product.status),
  }));

  const productFields: RecordField[] = productDialogMode === "edit" && productDraft
    ? [
        { key: "name", label: "Product", value: productDraft.name },
        { key: "sku", label: "SKU", value: productDraft.sku },
        { key: "category", label: "Category", value: productDraft.category, type: "select", options: dbCategories.map(c => ({ label: c.name, value: c.name })) },
        { key: "unit", label: "Unit", value: productDraft.unit, type: "select", options: ["Bag", "Kilogram", "Litre", "Metric Ton", "Piece", "Roll", "Set", "Unit"].map(u => ({ label: u, value: u })) },
        { key: "qtyOnHand", label: "Quantity", value: productDraft.qtyOnHand, type: "number" },
        { key: "reorderPoint", label: "Reorder Point", value: productDraft.reorderPoint, type: "number" },
        { key: "unitCost", label: "Unit Cost", value: productDraft.unitCost, type: "number" },
        { key: "sellingPrice", label: "Selling Price", value: productDraft.sellingPrice, type: "number" },
        { key: "currency", label: "Currency", value: productDraft.currency, type: "select", options: [{ label: "SLE. (Leone)", value: "SLL" }, { label: "USD (Dollar)", value: "USD" }] },
        { key: "outletId", label: "Outlet", value: productDraft.outletId || "", type: "select", options: dbOutlets.map(o => ({ label: o.name, value: o.id })) },
        { key: "supplierId", label: "Supplier", value: productDraft.supplierId || "", type: "select", options: dbSuppliers.map(s => ({ label: s.name, value: s.id })) },
        { key: "supplierPrice", label: "Supplier Price", value: productDraft.supplierPrice || 0, type: "number" },
      ]
    : selectedProduct
      ? [
          { key: "name", label: "Product", value: selectedProduct.name },
          { key: "sku", label: "SKU", value: selectedProduct.sku },
          { key: "category", label: "Category", value: selectedProduct.category },
          { key: "unit", label: "Unit", value: selectedProduct.unit },
          { key: "qtyOnHand", label: "Quantity", value: selectedProduct.qtyOnHand },
          { key: "reorderPoint", label: "Reorder Point", value: selectedProduct.reorderPoint },
          { key: "unitCost", label: "Unit Cost", value: formatMoney(selectedProduct.unitCost, selectedProduct.currency) },
          { key: "sellingPrice", label: "Selling Price", value: formatMoney(selectedProduct.sellingPrice, selectedProduct.currency) },
          { key: "profitPerUnit", label: "Profit / Unit", value: formatMoney(selectedProduct.profitPerUnit, selectedProduct.currency) },
          { key: "outlet", label: "Outlet", value: selectedProduct.outletName || "Not assigned" },
          { key: "supplier", label: "Supplier", value: selectedProduct.supplierName || "Not assigned" },
          { key: "supplierPrice", label: "Supplier Price", value: selectedProduct.supplierPrice ? formatMoney(selectedProduct.supplierPrice, selectedProduct.currency) : "N/A" },
          { key: "status", label: "Status", value: getStatusLabel(selectedProduct.status) },
        ]
      : [];

  function deriveStatus(qtyOnHand: number, reorderPoint: number): Product["status"] {
    if (qtyOnHand <= 0) {
      return "out_of_stock";
    }

    if (qtyOnHand <= reorderPoint) {
      return "low_stock";
    }

    return "in_stock";
  }

  function openProductDialog(mode: "view" | "edit", product: Product) {
    setSelectedProduct(product);
    setProductDraft(mode === "edit" ? { ...product } : null);
    setProductDialogMode(mode);
  }

  function updateProductDraft(key: string, value: string) {
    setProductDraft((current) => {
      if (!current) {
        return current;
      }

      if (key === "qtyOnHand" || key === "reorderPoint" || key === "unitCost" || key === "sellingPrice" || key === "supplierPrice") {
        return { ...current, [key]: Number(value) };
      }

      return { ...current, [key]: value } as Product;
    });
  }

  async function saveProduct() {
    if (!productDraft) {
      return;
    }

    const categoryId = dbCategories.find((c) => c.name === productDraft.category)?.id || "";

    const normalizedProduct = {
      ...productDraft,
      categoryId,
      profitPerUnit: Number((productDraft.sellingPrice - productDraft.unitCost).toFixed(2)),
      status: deriveStatus(productDraft.qtyOnHand, productDraft.reorderPoint),
      updatedAt: new Date().toISOString(),
    };

    try {
      const updatedProduct = await apiUpdateProduct(normalizedProduct);
      setProductRows((current) => current.map((product) => (product.id === updatedProduct.id ? updatedProduct : product)));
      setSelectedProduct(updatedProduct);
      setProductDialogMode(null);
      setProductDraft(null);
      toast.success(`Updated ${updatedProduct.name}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update product.");
    }
  }

  function handleDownloadProductPDF(product: Product) {
    const columns = [
      { key: "label", label: "Property" },
      { key: "value", label: "Value" },
    ];
    
    const rows = [
      { label: "Item Name", value: product.name },
      { label: "Item Code", value: product.sku },
      { label: "Category", value: product.category },
      { label: "Cost Price", value: formatMoney(product.unitCost, product.currency) },
      { label: "Selling Price", value: formatMoney(product.sellingPrice, product.currency) },
      { label: "Margin per Unit", value: formatMoney(product.profitPerUnit, product.currency) },
      { label: "Station/Outlet", value: product.outletName || "Not assigned" },
      { label: "Qty Available", value: product.qtyOnHand },
      { label: "Current Status", value: getStatusLabel(product.status) },
      { label: "Last Modified", value: new Date(product.createdAt).toLocaleString() },
    ];

    exportRowsToPdf({
      columns,
      rows,
      fileName: `product-${product.sku.toLowerCase()}`,
      title: `Product Specification: ${product.name}`,
    });
    toast.success(`Exporting ${product.name} datasheet...`);
  }

  async function deleteProduct() {
    if (!productToDelete) {
      return;
    }

    try {
      await apiDeleteProduct(productToDelete.id);
      setProductRows((current) => current.filter((product) => product.id !== productToDelete.id));
      toast.success(`Deleted ${productToDelete.name}.`);
      setProductToDelete(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete product.");
    }
  }

  function handleProductCreated(product: Product) {
    setProductRows((current) => [product, ...current]);
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        <PageIntro
          eyebrow={<><Sparkles className="h-3 w-3" /> {activeTenant?.slug === 'tacugama' ? 'Sanctuary Registry' : 'Ferry Catalog'}</>}
          title="Ticket & Item Catalog"
          description={activeTenant?.slug === 'tacugama' 
            ? "Manage sanctuary entry passes, souvenirs, and conservation support merchandise."
            : "Central registry for vessel tickets, onboard supplies, and transportation services."}
          actions={
            <>
              <ExportMenuButton
                fileName="catalog-inventory"
                title="Catalog Ledger"
                columns={exportColumns}
                rows={exportRows}
              />
              <Button type="button" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </>
          }
        />

        <MetricGrid>
          {summaryCards.map((card) => (
            <MetricCard
              key={card.label}
              label={card.label}
              value={card.value}
              icon={<card.icon className="h-6 w-6" strokeWidth={2.5} />}
              tone={card.tone}
              footer={card.footer}
            />
          ))}
        </MetricGrid>

        <SurfacePanel className="mb-2">
          <div className="flex flex-col gap-4">
            <SurfaceHeader
              title={activeTenant?.slug === 'tacugama' ? 'Merchandise Catalog' : 'Service & Item Catalog'}
              description="Search, filter, and manage catalog items with confidence."
              meta={
                <>
                  <InfoChip>{filteredProducts.length} visible products</InfoChip>
                  <InfoChip>{activeFiltersCount} active filters</InfoChip>
                </>
              }
            />
            <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by product name, SKU, or category..."
                  className="h-10 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring/50 focus:ring-0"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:justify-end">
                  <Select value={outletFilter} onValueChange={setOutletFilter}>
                    <SelectTrigger className="h-10 w-full sm:w-[160px]">
                      <SelectValue placeholder="All Outlets" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Outlets</SelectItem>
                      {dbOutlets.map((outlet) => (
                        <SelectItem key={outlet.id} value={outlet.id}>
                          {outlet.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-10 w-full sm:w-[160px]">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryOptions.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 w-full sm:w-[150px]">
                    <SelectValue placeholder="All Products" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Products</SelectItem>
                    <SelectItem value="in_stock">In Stock</SelectItem>
                    <SelectItem value="low_stock">Low Stock</SelectItem>
                    <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                  </SelectContent>
                </Select>

                <ExportMenuButton
                  fileName="products-catalog"
                  title="Products Catalog"
                  columns={exportColumns}
                  rows={exportRows}
                />
              </div>
            </div>
          </div>
        </SurfacePanel>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-8 px-2">
            <div>
            <h2 className="text-[1.5rem] font-bold tracking-tight text-[#0f172a]">Ticketing & Service Registry</h2>
            <p className="mt-1 text-[0.95rem] font-medium text-slate-500">Full visibility into ticket pricing, operational capacity, and availability status.</p>
          </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50/50 rounded-full border border-blue-100">
              <div className="h-2 w-2 rounded-full bg-blue-500" />
              <span className="text-[0.75rem] font-bold text-blue-600 uppercase tracking-tighter">Synced with current filters</span>
            </div>
          </div>

          <div className="overflow-x-auto sidebar-scrollbar">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  {["Ticket/Product", "SKU/Code", "Category", "Gate/Office", "Unit Cost", "Price", "Available", "Status", "Actions"].map((heading) => (
                    <th key={heading} className="px-6 py-5 text-left text-[0.75rem] font-bold uppercase tracking-[0.15em] text-slate-400 first:pl-2">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-50">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                           <Boxes className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-bold text-slate-400 italic">No products matched your ledger criteria</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    return (
                      <tr key={product.id} className="group transition-all hover:bg-slate-50/50">
                        <td className="whitespace-nowrap px-6 py-6 first:pl-2">
                          <div className="flex items-center gap-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-400 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300 shadow-sm border border-slate-100/50">
                              <Boxes className="h-5 w-5" strokeWidth={2.5} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[0.95rem] font-bold text-slate-900 truncate">{product.name}</div>
                              <div className="mt-0.5 text-[0.75rem] font-medium text-slate-400 capitalize">{product.unit || 'Standard'} unit</div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-6">
                          <span className="text-[0.8rem] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                            {product.sku}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-6">
                          <span className="inline-flex rounded-full bg-blue-50/50 px-3 py-1 text-[0.7rem] font-bold text-blue-500 border border-blue-100/50 uppercase tracking-tighter">
                            {product.category}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-6">
                           <span className="text-[0.85rem] font-medium text-slate-500">{product.outletName || "N/A"}</span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-6 text-[0.85rem] font-medium text-slate-400">
                          {formatMoney(product.unitCost, product.currency).replace(' ', '')}
                        </td>
                        <td className="whitespace-nowrap px-6 py-6 text-[0.95rem] font-black text-slate-900">
                          {formatMoney(product.sellingPrice, product.currency).replace(' ', '')}
                        </td>
                        <td className="whitespace-nowrap px-6 py-6 text-[0.95rem] font-bold text-slate-900">
                          {product.qtyOnHand}
                        </td>
                        <td className="whitespace-nowrap px-6 py-6">
                          <span className={cn("px-4 py-1.5 rounded-full text-[0.7rem] font-black uppercase tracking-tight", getStatusClasses(product.status))}>
                            {getStatusLabel(product.status)}
                          </span>
                        </td>
                        <td className="px-6 py-6 text-right">
                          <div>
                            <ActionIconButtons
                              label={product.name}
                              onView={() => openProductDialog("view", product)}
                              onEdit={() => openProductDialog("edit", product)}
                              onDownloadPDF={() => handleDownloadProductPDF(product)}
                              onDelete={() => setProductToDelete(product)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <AddProductModal
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={handleProductCreated}
        categories={dbCategories}
        outlets={dbOutlets}
        suppliers={dbSuppliers}
      />

      <RecordDialog
        open={productDialogMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setProductDialogMode(null);
            setProductDraft(null);
          }
        }}
        mode={productDialogMode === "edit" ? "edit" : "view"}
        title={productDialogMode === "edit" ? "Edit product" : "View product"}
        description={selectedProduct ? `Manage ${selectedProduct.name} from the product catalog.` : ""}
        fields={productFields}
        onFieldChange={updateProductDraft}
        onSubmit={saveProduct}
      />

      <DeleteRecordDialog
        open={productToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setProductToDelete(null);
          }
        }}
        title="Delete product"
        description={productToDelete ? `This will permanently remove ${productToDelete.name} from the product catalog.` : ""}
        onConfirm={deleteProduct}
      />
    </>
  );
}
