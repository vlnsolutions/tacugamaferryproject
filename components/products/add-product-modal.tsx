"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createProduct, fetchCategories, fetchOutlets, fetchSuppliers, suggestSku } from "@/lib/client/ticketing-api";
import { productUnits } from "@/lib/mock-data";
import type { Product } from "@/lib/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";

interface FormData {
  type: "merchandise" | "ticket";
  sku: string;
  name: string;
  category: string;
  unit: string;
  qtyOnHand: string;
  reorderPoint: string;
  unitCost: string;
  sellingPrice: string;
  currency: string;
  outletId: string;
  supplierId: string;
  supplierPrice: string;
}

interface FormErrors {
  [key: string]: string;
}

const initialForm: FormData = {
  type: "ticket",
  sku: "",
  name: "",
  category: "",
  unit: "Ticket",
  qtyOnHand: "0",
  reorderPoint: "0",
  unitCost: "0",
  sellingPrice: "",
  currency: "SLL",
  outletId: "",
  supplierId: "",
  supplierPrice: "0",
};

export function AddProductModal({
  open,
  onOpenChange,
  onCreated,
  categories,
  outlets,
  suppliers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (product: Product) => void;
  categories?: { id: string; name: string }[];
  outlets?: { id: string; name: string }[];
  suppliers?: { id: string; name: string }[];
}) {
  const { activeTenant } = useTenant();
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [internalCategories, setInternalCategories] = useState<{ id: string; name: string }[]>([]);
  const [internalOutlets, setInternalOutlets] = useState<{ id: string; name: string }[]>([]);
  const [internalSuppliers, setInternalSuppliers] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!open) return;
    
    async function loadResources() {
      try {
        const [cats, outs, sups] = await Promise.all([
          fetchCategories(),
          fetchOutlets(),
          fetchSuppliers(activeTenant?.id)
        ]);
        setInternalCategories(cats);
        setInternalOutlets(outs);
        setInternalSuppliers(sups);
      } catch (error) {
        console.error("Failed to load modal resources:", error);
      }
    }
    
    loadResources();
  }, [open]);

  const categoryOptions = useMemo(() => {
    return internalCategories.length > 0 ? internalCategories : (categories || []);
  }, [categories, internalCategories]);

  const outletOptions = useMemo(() => {
    return internalOutlets.length > 0 ? internalOutlets : (outlets || []);
  }, [outlets, internalOutlets]);
  
  const supplierOptions = useMemo(() => {
    return internalSuppliers.length > 0 ? internalSuppliers : (suppliers || []);
  }, [suppliers, internalSuppliers]);

  // Handle automatic SKU generation
  useEffect(() => {
    if (!open || !form.name.trim() || form.sku.trim().length > 0) {
      return;
    }

    const firstWord = form.name.trim().split(/\s+/)[0];
    if (firstWord.length < 2) return;

    const timer = setTimeout(async () => {
      try {
        const suggestion = await suggestSku(form.name);
        // Only update if the field is still empty to avoid overwriting user input
        setForm((prev) => {
          if (prev.sku.trim().length > 0) return prev;
          return { ...prev, sku: suggestion };
        });
      } catch (error) {
        console.error("Failed to suggest SKU:", error);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [form.name, open, form.sku]);

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.sku.trim()) errs.sku = "SKU is required";
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.category) errs.category = "Select a category";
    if (form.type === "merchandise") {
       if (!form.qtyOnHand || isNaN(Number(form.qtyOnHand))) errs.qtyOnHand = "Invalid quantity";
       if (!form.unitCost || isNaN(Number(form.unitCost))) errs.unitCost = "Invalid cost";
    }
    if (!form.sellingPrice || isNaN(Number(form.sellingPrice)) || Number(form.sellingPrice) <= 0)
      errs.sellingPrice = "Enter a valid selling price";
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSaving(true);

    try {
      const categoryId = categories?.find(c => c.name === form.category)?.id || "";
      const product = await createProduct({
        sku: form.sku,
        name: form.name,
        category: form.category,
        categoryId,
        unit: form.unit,
        qtyOnHand: Number(form.qtyOnHand),
        reorderPoint: Number(form.reorderPoint),
        unitCost: Number(form.unitCost),
        sellingPrice: Number(form.sellingPrice),
        currency: form.currency as Product["currency"],
        outletId: form.outletId || undefined,
        supplierId: form.supplierId || undefined,
        supplierPrice: Number(form.supplierPrice) || 0,
        tenantId: activeTenant?.id || "",
      });

      toast.success("Product added successfully", {
        description: `${product.name} (${product.sku}) has been added to inventory.`,
      });
      setForm(initialForm);
      setErrors({});
      onCreated?.(product);
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add product.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleClose(isOpen: boolean) {
    if (!isOpen) {
      setForm(initialForm);
      setErrors({});
    }
    onOpenChange(isOpen);
  }

  function updateField(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">Add New Product</DialogTitle>
          <DialogDescription className="text-[13px] text-muted-foreground">
            Fill in the product details below. All fields marked are required.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-2">
          {/* Type Selector */}
          <div className="flex flex-col gap-1.5 mb-2">
            <Label className="text-[0.65rem] font-black uppercase tracking-widest text-slate-400">Catalog Entry Type</Label>
            <div className="flex gap-2">
               <button 
                 type="button"
                 onClick={() => setForm({...form, type: 'ticket', unit: 'Ticket'})}
                 className={cn(
                   "flex-1 py-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2",
                   form.type === 'ticket' ? "bg-primary text-white border-primary" : "bg-slate-50 text-slate-500 border-slate-100"
                 )}
               >
                 🎫 Ticket Type
               </button>
               <button 
                 type="button"
                 onClick={() => setForm({...form, type: 'merchandise', unit: 'Piece'})}
                 className={cn(
                   "flex-1 py-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2",
                   form.type === 'merchandise' ? "bg-primary text-white border-primary" : "bg-slate-50 text-slate-500 border-slate-100"
                 )}
               >
                 📦 Merchandise
               </button>
            </div>
          </div>
          {/* SKU */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sku" className="text-[13px]">SKU</Label>
            <Input
              id="sku"
              placeholder="e.g. CEM-50KG-002"
              value={form.sku}
              onChange={(e) => updateField("sku", e.target.value)}
              aria-invalid={!!errors.sku}
              className="h-9 text-[13px]"
            />
            {errors.sku && (
              <p className="text-[12px] text-destructive">{errors.sku}</p>
            )}
          </div>

          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name" className="text-[13px]">Product Name</Label>
            <Input
              id="name"
              placeholder="e.g. Portland Cement 50kg"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              aria-invalid={!!errors.name}
              className="h-9 text-[13px]"
            />
            {errors.name && (
              <p className="text-[12px] text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => updateField("category", v)}
              >
                <SelectTrigger aria-invalid={!!errors.category} className="w-full h-9 text-[13px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-[12px] text-destructive">{errors.category}</p>
              )}
            </div>
            {form.type === 'merchandise' && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Unit</Label>
                <Select
                  value={form.unit}
                  onValueChange={(v) => updateField("unit", v)}
                >
                  <SelectTrigger aria-invalid={!!errors.unit} className="w-full h-9 text-[13px]">
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {productUnits.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.unit && (
                  <p className="text-[12px] text-destructive">{errors.unit}</p>
                )}
              </div>
            )}
          </div>

          {/* Outlet & Supplier Selection */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Assign to Outlet</Label>
              <Select
                value={form.outletId}
                onValueChange={(v) => updateField("outletId", v)}
              >
                <SelectTrigger className="w-full h-9 text-[13px]">
                  <SelectValue placeholder="Select an outlet" />
                </SelectTrigger>
                <SelectContent>
                  {outletOptions?.map((outlet) => (
                    <SelectItem key={outlet.id} value={outlet.id}>
                      {outlet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          {form.type === 'merchandise' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label className="text-[13px]">Supplier</Label>
                <Select
                  value={form.supplierId}
                  onValueChange={(v) => updateField("supplierId", v)}
                >
                  <SelectTrigger className="w-full h-9 text-[13px]">
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {supplierOptions?.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="supplierPrice" className="text-[13px]">Supplier Price (Purchase Cost)</Label>
                <Input
                  id="supplierPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0.00"
                  value={form.supplierPrice}
                  onChange={(e) => {
                    updateField("supplierPrice", e.target.value);
                    if (!form.unitCost) updateField("unitCost", e.target.value);
                  }}
                  className="h-9 text-[13px]"
                />
              </div>
            </div>
          )}
          </div>

          {form.type === 'merchandise' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="qtyOnHand" className="text-[13px]">Initial Quantity</Label>
                <Input
                  id="qtyOnHand"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={form.qtyOnHand}
                  onChange={(e) => updateField("qtyOnHand", e.target.value)}
                  aria-invalid={!!errors.qtyOnHand}
                  className="h-9 text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reorderPoint" className="text-[13px]">Reorder Point</Label>
                <Input
                  id="reorderPoint"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={form.reorderPoint}
                  onChange={(e) => updateField("reorderPoint", e.target.value)}
                  className="h-9 text-[13px]"
                />
              </div>
            </div>
          )}

          {/* Cost, Price & Currency */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="unitCost" className="text-[13px]">Unit Cost</Label>
              <Input
                id="unitCost"
                type="number"
                min={0}
                step="0.01"
                placeholder="0"
                value={form.unitCost}
                onChange={(e) => updateField("unitCost", e.target.value)}
                aria-invalid={!!errors.unitCost}
                className="h-9 text-[13px]"
              />
              {errors.unitCost && (
                <p className="text-[12px] text-destructive">{errors.unitCost}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sellingPrice" className="text-[13px]">Selling Price</Label>
              <Input
                id="sellingPrice"
                type="number"
                min={0}
                step="0.01"
                placeholder="0"
                value={form.sellingPrice}
                onChange={(e) => updateField("sellingPrice", e.target.value)}
                aria-invalid={!!errors.sellingPrice}
                className="h-9 text-[13px]"
              />
              {errors.sellingPrice && (
                <p className="text-[12px] text-destructive">{errors.sellingPrice}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-[13px]">Currency</Label>
              <Select
                value={form.currency}
                onValueChange={(v) => updateField("currency", v)}
              >
                <SelectTrigger className="w-full h-9 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SLL">SLE. (Leone)</SelectItem>
                  <SelectItem value="USD">USD (Dollar)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {Number(form.unitCost) > 0 && Number(form.sellingPrice) > 0 ? (
            <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
              Profit per product: <span className="font-semibold text-foreground">{(Number(form.sellingPrice) - Number(form.unitCost)).toFixed(2)}</span>
            </div>
          ) : null}

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              size="sm"
              className="text-[13px]"
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSaving}>
              Add Product
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

