"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Ticket, 
  X, 
  Plus, 
  Trash2, 
  ShoppingCart, 
  Users, 
  CreditCard, 
  CheckCircle2, 
  Receipt,
  UserCircle,
  TreePine,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";
import { createSale } from "@/lib/client/ticketing-api";
import { ReceiptView } from "@/components/sales/receipt-view";
import type { Customer, GuestProfile, Outlet, Product, SaleRecord } from "@/lib/types";

export function TacugamaAddSaleDialog({
  open,
  onOpenChange,
  products,
  guests,
  outlets,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  guests: GuestProfile[];
  outlets: Outlet[];
  onCreated: (sale: SaleRecord) => void;
}) {
  const { activeTenant } = useTenant();
  const [isSaving, setIsSaving] = useState(false);
  const [createdSale, setCreatedSale] = useState<SaleRecord | null>(null);
  
  const [visitType, setVisitType] = useState<"Adult" | "Child">("Adult");
  const [tourType, setTourType] = useState<string>("Chimpanzee Tour");
  
  const [formData, setFormData] = useState({
    guestId: "",
    paymentType: "CASH",
    outletId: outlets[0]?.id || "",
    saleNumber: "",
    items: [] as any[]
  });

  const tourPrices: Record<string, { Adult: number, Child: number }> = {
    "Chimpanzee Tour": { Adult: 100, Child: 50 },
    "Rope Walk": { Adult: 80, Child: 40 },
    "Combo (Tour + Rope)": { Adult: 150, Child: 75 }
  };

  const [currentSelection, setCurrentSelection] = useState({
    productId: "",
    quantity: "1",
    unitPrice: "100"
  });

  useEffect(() => {
    const price = tourPrices[tourType]?.[visitType] || 0;
    setCurrentSelection(prev => ({ ...prev, unitPrice: price.toString() }));
  }, [visitType, tourType]);

  const estimatedTotal = useMemo(() => {
    const fromItems = formData.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    if (fromItems > 0) return fromItems;
    return (Number(currentSelection.quantity) || 0) * (Number(currentSelection.unitPrice) || 0);
  }, [formData.items, currentSelection]);

  useEffect(() => {
    if (open && !createdSale) {
      const loadRef = async () => {
        try {
          const { suggestSaleNumber } = await import("@/lib/client/ticketing-api");
          const num = await suggestSaleNumber('tacugama');
          setFormData(prev => ({ ...prev, saleNumber: num }));
        } catch (e) {
          console.warn("Failed to suggest sale number");
        }
      };
      loadRef();
    }
  }, [open, createdSale]);

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFormData({ guestId: "", paymentType: "CASH", outletId: outlets[0]?.id || "", saleNumber: "", items: [] });
      setCreatedSale(null);
      setVisitType("Adult");
      setTourType("Chimpanzee Tour");
      setCurrentSelection({ productId: "", quantity: "1", unitPrice: "100" });
    }
    onOpenChange(nextOpen);
  };

  const addItem = () => {
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      productId: "tk-tac-tour", // Correct ID from seed data
      productName: `${tourType} (${visitType})`,
      quantity: Number(currentSelection.quantity),
      unitPrice: Number(currentSelection.unitPrice)
    };
    setFormData(prev => ({ ...prev, items: [...prev.items, newItem] }));
    toast.success("Ticket added to transaction");
  };

  const removeItem = (id: string) => {
    setFormData(prev => ({ ...prev, items: prev.items.filter(i => i.id !== id) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let itemsToSubmit = formData.items;
    
    // If list is empty, use the current selection as a single item
    if (itemsToSubmit.length === 0) {
      itemsToSubmit = [{
        productId: "tk-tac-tour",
        productName: `${tourType} (${visitType})`,
        quantity: Number(currentSelection.quantity),
        unitPrice: Number(currentSelection.unitPrice)
      }];
    }

    if (itemsToSubmit.length === 1 && itemsToSubmit[0].quantity === 0) {
      return toast.error("Please add at least one ticket");
    }

    setIsSaving(true);
    try {
      const sale = await createSale({
        saleNumber: formData.saleNumber,
        customer: "Walk-in Guest",
        paymentType: formData.paymentType as any,
        outletId: formData.outletId,
        status: "completed",
        soldAt: new Date().toISOString(),
        tenantId: "tacugama",
        items: itemsToSubmit.map(i => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          customer: "Walk-in Guest"
        }))
      }, "/api/tacugama/sales");

      setCreatedSale(sale);
      onCreated(sale);
      toast.success("Sanctuary sale authorized");
    } catch (error) {
      toast.error("Failed to process sale");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[640px] p-0 overflow-hidden bg-white border-none shadow-2xl rounded-[40px]">
        <DialogHeader className="sr-only">
          <DialogTitle>Issue Sanctuary Ticket</DialogTitle>
          <DialogDescription>POS Terminal for Tacugama Sanctuary operations.</DialogDescription>
        </DialogHeader>

        {createdSale ? (
          <div className="flex flex-col items-center justify-center min-h-[600px] p-12 bg-white text-center animate-in fade-in zoom-in duration-500">
            <div className="h-24 w-24 rounded-full bg-blue-50 flex items-center justify-center mb-8 border border-blue-100 shadow-sm">
              <CheckCircle2 className="h-12 w-12 text-blue-500" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Sale Complete</h2>
            <p className="text-slate-500 font-bold mb-10">#{createdSale.saleNumber} &bull; {createdSale.customer}</p>
            <div className="w-full max-w-sm bg-slate-50 rounded-[32px] p-8 border border-slate-100 shadow-sm mb-10">
               <ReceiptView sale={createdSale} />
            </div>
            <Button onClick={() => handleClose(false)} className="w-full max-w-xs h-14 rounded-2xl font-black bg-slate-900 text-white shadow-lg shadow-black/10">
              Close Terminal
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col h-full max-h-[90vh]">
            {/* Custom Header */}
            <div className="px-10 py-8 bg-blue-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-5">
                <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
                  <TreePine className="h-7 w-7 text-blue-100" />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tight leading-none">Tacugama POS</h1>
                  <p className="text-blue-100/60 font-bold text-xs uppercase tracking-widest mt-1.5">Sanctuary Sales Terminal</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" type="button" onClick={() => handleClose(false)} className="rounded-full h-10 w-10 text-white hover:bg-white/10">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden bg-white">
              <div className="md:col-span-7 p-8 space-y-8 overflow-y-auto custom-scrollbar border-r border-slate-50">
                {/* Visit Configuration */}
                <section className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Visit Category</Label>
                      <ToggleGroup 
                        type="single" 
                        value={visitType} 
                        onValueChange={(v: any) => v && setVisitType(v)}
                        className="w-full bg-slate-50 p-1 rounded-2xl border border-slate-100"
                      >
                        <ToggleGroupItem value="Adult" className="flex-1 h-12 rounded-xl data-[state=on]:bg-white data-[state=on]:text-blue-700 data-[state=on]:shadow-sm font-black text-xs transition-all">
                          Adult
                        </ToggleGroupItem>
                        <ToggleGroupItem value="Child" className="flex-1 h-12 rounded-xl data-[state=on]:bg-white data-[state=on]:text-blue-700 data-[state=on]:shadow-sm font-black text-xs transition-all">
                          Child
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </div>

                    <div className="space-y-4">
                      <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Quantity</Label>
                      <Input 
                        type="number" 
                        min="1" 
                        value={currentSelection.quantity} 
                        onChange={e => setCurrentSelection({...currentSelection, quantity: e.target.value})}
                        className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-black text-xl text-center"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Select Experience</Label>
                    <div className="grid grid-cols-1 gap-3">
                      {Object.keys(tourPrices).map(name => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setTourType(name)}
                          className={cn(
                            "flex items-center justify-between p-5 rounded-[24px] border-2 transition-all text-left",
                            tourType === name 
                              ? "border-blue-500 bg-blue-50 shadow-lg shadow-blue-500/10" 
                              : "border-slate-100 bg-white hover:border-slate-200"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "h-10 w-10 rounded-xl flex items-center justify-center",
                              tourType === name ? "bg-blue-500 text-white" : "bg-slate-50 text-slate-400"
                            )}>
                              <Ticket className="h-5 w-5" />
                            </div>
                            <div>
                              <p className={cn("font-black text-sm", tourType === name ? "text-blue-900" : "text-slate-700")}>{name}</p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Guided Experience</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn("font-black text-lg tabular-nums", tourType === name ? "text-blue-700" : "text-slate-900")}>
                              SLE {tourPrices[name][visitType]}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button type="button" onClick={addItem} className="w-full h-14 bg-blue-600/10 hover:bg-blue-600/20 text-blue-700 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-blue-200 border-dashed flex items-center justify-center gap-3">
                    <Plus className="h-4 w-4" /> Add to Ticket
                  </Button>
                </section>

                {/* Items Summary */}
                {formData.items.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-slate-50">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">Ticket Breakdown</Label>
                    <div className="space-y-3">
                      {formData.items.map(item => (
                        <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group animate-in slide-in-from-left-2 duration-300">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-white border border-slate-100 flex items-center justify-center font-black text-blue-600 text-xs shadow-sm">{item.quantity}x</div>
                            <div>
                              <p className="text-xs font-black text-slate-900 leading-tight">{item.productName}</p>
                              <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">Confirmed Selection</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <p className="font-black text-xs text-slate-900 tabular-nums">SLE {(item.quantity * item.unitPrice).toLocaleString()}</p>
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="h-8 w-8 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar: Payment & Totals */}
              <div className="md:col-span-5 p-8 bg-slate-50/50 flex flex-col justify-between border-l border-slate-50">
                <div className="space-y-10">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <CreditCard className="h-5 w-5 text-blue-500" />
                      <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Payment Process</Label>
                    </div>
                    
                    <Select value={formData.paymentType} onValueChange={v => setFormData({...formData, paymentType: v})}>
                      <SelectTrigger className="h-14 rounded-2xl border-slate-100 bg-white font-black text-slate-900 shadow-sm">
                        <SelectValue placeholder="Payment Method" />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-slate-100 p-2">
                        <SelectItem value="CASH" className="rounded-xl py-3 font-bold">Physical Cash</SelectItem>
                        <SelectItem value="ORANGE_MONEY" className="rounded-xl py-3 font-bold">Orange Money</SelectItem>
                        <SelectItem value="AFRI_MONEY" className="rounded-xl py-3 font-bold">Afri Money</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl relative overflow-hidden ring-4 ring-white shadow-black/5">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
                    <div className="relative space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge className="bg-white/10 text-white/60 hover:bg-white/10 border-none font-black text-[9px] uppercase tracking-[0.2em] px-3">Order Total</Badge>
                        <Receipt className="h-4 w-4 text-white/20" />
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black tracking-tighter tabular-nums leading-none">
                          {estimatedTotal.toLocaleString()}
                        </span>
                        <span className="text-sm font-black text-blue-400">SLE</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 pt-10">
                  <Button 
                    type="submit" 
                    disabled={isSaving || !tourType} 
                    className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-xl shadow-blue-600/20 font-black uppercase tracking-[0.1em] text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                  >
                    {isSaving ? "Authorizing..." : "Complete Sanctuary Sale"}
                  </Button>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => handleClose(false)} 
                    className="w-full h-10 rounded-xl text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-rose-500 hover:bg-rose-50 transition-all"
                  >
                    Discard Transaction
                  </Button>
                </div>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
