import { useState, useEffect, useMemo } from "react";
import { 
  Calendar, 
  Hash, 
  CreditCard, 
  Store, 
  Package, 
  Info, 
  Plus, 
  Trash2, 
  Banknote, 
  Ticket, 
  Users, 
  Clock, 
  ShoppingCart, 
  X, 
  ArrowRight,
  CheckCircle2,
  MapPin,
  Ship,
  ChevronRight,
  Receipt,
  QrCode,
  Printer
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { createSale } from "@/lib/client/ticketing-api";
import { ReceiptView } from "./receipt-view";
import type { Customer, Outlet, Product, SaleRecord } from "@/lib/types";
import { Separator } from "@/components/ui/separator";
import { useTenant } from "@/hooks/use-tenant";
import { Badge } from "@/components/ui/badge";

type FormState = {
  saleNumber: string;
  customer: string;
  productId: string;
  quantity: string;
  unitPrice: string;
  soldBy: string;
  paymentType: string;
  outletId: string;
  memoNumber: string;
  status: string;
  soldAt: string;
  notes: string;
  customerPhone: string;
  customerEmail: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    unit: string;
    tripId?: string;
    tripLabel?: string;
  }>;
};

const initialForm: FormState = {
  saleNumber: "",
  customer: "Walk-in",
  productId: "",
  quantity: "1",
  unitPrice: "",
  soldBy: "",
  paymentType: "CASH",
  outletId: "",
  memoNumber: "",
  status: "completed",
  soldAt: new Date().toISOString().slice(0, 10),
  notes: "",
  customerPhone: "",
  customerEmail: "",
  items: [],
};

export function AddSaleDialog({
  open,
  onOpenChange,
  products,
  customers,
  outlets,
  defaultSoldBy,
  preselectedOutletId,
  lockOutlet,
  onCreated,
  apiPath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  customers: Customer[];
  outlets: Outlet[];
  defaultSoldBy: string;
  preselectedOutletId?: string;
  lockOutlet?: boolean;
  onCreated: (sale: SaleRecord) => Promise<void> | void;
  apiPath?: string;
}) {
  const { activeTenant } = useTenant();
  const [form, setForm] = useState<FormState>({ 
    ...initialForm, 
    soldBy: defaultSoldBy,
    outletId: preselectedOutletId || ""
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingResources, setIsLoadingResources] = useState(false);
  const [createdSale, setCreatedSale] = useState<SaleRecord | null>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [passengerType, setPassengerType] = useState<string>("Adult");
  const [ticketClass, setTicketClass] = useState<string>("General");
  const [routeId, setRouteId] = useState<string>("");

  const [currentSelection, setCurrentSelection] = useState({
    productId: "",
    quantity: "1",
    unitPrice: "",
    tripId: ""
  });

  useEffect(() => {
    if (open) {
      const loadTrips = async () => {
        try {
          const { fetchTrips } = await import("@/lib/client/ticketing-api");
          const data = await fetchTrips(activeTenant?.id, routeId || undefined);
          setTrips(data);
          
          if (data.length > 0) {
            const currentStillValid = data.some((t: any) => t.id === currentSelection.tripId);
            if (!currentStillValid) {
              updateSelection("tripId", data[0].id);
            }
          } else {
            updateSelection("tripId", "");
          }
        } catch (e) {
          console.error("Failed to load trips for route:", e);
        }
      };
      loadTrips();
    }
  }, [routeId, open, activeTenant?.id]);

  useEffect(() => {
    if (open) {
      const loadResources = async () => {
         setIsLoadingResources(true);
         try {
           const { fetchRoutes } = await import("@/lib/client/ticketing-api");
           const routesData = await fetchRoutes(activeTenant?.id);
           setRoutes(routesData);
           if (routesData.length > 0 && !routeId) {
             const defaultRoute = routesData.find((r: any) => 
               r.name?.toLowerCase().includes("government wharf") || 
               r.name?.toLowerCase().includes("gov wharf")
             );
             setRouteId(defaultRoute?.id || routesData[0].id);
           }
         } catch (e) {
           console.error("Failed to load resources:", e);
         } finally {
           setIsLoadingResources(false);
         }
      };
      loadResources();
    }
  }, [open, activeTenant?.id]);

  useEffect(() => {
    if (!routeId || products.length === 0) return;
    
    const selectedRoute = routes.find((r: any) => r.id === routeId);
    const routeName = selectedRoute?.name?.toLowerCase() || "";
    
    const isLungiRoute = routeId === "ft-lungi" || routeId === "lungi-ft" || routeId === "route-ab-lg" || routeId === "route-lg-ab" || routeName.includes("lungi") || routeName.includes("aberdeen");
    const isGovWharf = !isLungiRoute && (routeName.includes("gov") || routeName.includes("government"));
    
    const pType = passengerType.toLowerCase();
    const tClass = ticketClass.toLowerCase();

    const match = products.find(p => {
      if (!p.name) return false;
      const name = p.name.toLowerCase();
      const matchesType = name.includes(pType);
      const matchesClass = tClass === "vip" ? name.includes("vip") : (name.includes("standard") || name.includes("general"));
      const matchesRoute = isGovWharf ? (name.includes("gov") || name.includes("wharf")) : (isLungiRoute || name.includes("lungi"));
      return matchesType && matchesClass && matchesRoute;
    });

    if (match) {
      let price = match.sellingPrice.toString();
      if (tClass === "vip") {
        if (pType === "adult") price = "100";
        if (pType === "child") price = "50";
        if (pType === "car") price = "400";
      } else {
        if (pType === "adult") price = "40";
        if (pType === "child") price = "20";
        if (pType === "car") price = "250";
      }

      setCurrentSelection((prev: any) => ({
        ...prev,
        productId: match.id,
        unitPrice: price
      }));
    } else {
      if (pType === "adult" || pType === "child" || pType === "car") {
        let price = "0";
        if (tClass === "vip") {
          price = pType === "adult" ? "100" : pType === "child" ? "50" : "400";
        } else {
          price = pType === "adult" ? "40" : pType === "child" ? "20" : "250";
        }
        const typeMatch = products.find(p => p.name?.toLowerCase().includes(pType));
        if (typeMatch) {
          setCurrentSelection((prev: any) => ({
            ...prev,
            productId: typeMatch.id,
            unitPrice: price
          }));
        }
      }
    }
  }, [passengerType, ticketClass, routeId, products, routes]);

  useEffect(() => {
    if (open && !createdSale) {
      const loadRef = async () => {
        try {
          const { suggestSaleNumber } = await import("@/lib/client/ticketing-api");
          const num = await suggestSaleNumber();
          setForm((prev: FormState) => ({ ...prev, saleNumber: num }));
        } catch (e) {
          console.warn("Failed to suggest sale number:", e);
        }
      };
      loadRef();
    }
  }, [open, createdSale]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === currentSelection.productId) || null,
    [currentSelection.productId, products]
  );

  const estimatedTotal = useMemo(() => {
    const fromItems = form.items.reduce((sum: number, item: any) => sum + (item.quantity * item.unitPrice), 0);
    if (fromItems > 0) return fromItems;
    return (Number(currentSelection.quantity) || 0) * (Number(currentSelection.unitPrice) || 0);
  }, [form.items, currentSelection.quantity, currentSelection.unitPrice]);

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setForm({ ...initialForm, soldBy: defaultSoldBy });
      setPassengerType("Adult");
      setTicketClass("General");
      setErrors({});
      setCreatedSale(null);
      setCurrentSelection({
        productId: "",
        quantity: "1",
        unitPrice: "",
        tripId: ""
      });
    }
    onOpenChange(nextOpen);
  }

  function updateField(field: keyof FormState, value: any) {
    setForm((current: FormState) => ({ ...current, [field]: value }));
  }

  function updateSelection(field: keyof typeof currentSelection, value: string) {
    setCurrentSelection((prev: any) => ({ ...prev, [field]: value }));
  }

  function addItem() {
    if (!selectedProduct) return;
    const qty = Number(currentSelection.quantity);
    const price = Number(currentSelection.unitPrice);

    if (qty <= 0) {
      toast.error("Quantity must be greater than zero");
      return;
    }

    const selectedTrip = trips.find((t: any) => t.id === currentSelection.tripId);
    
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: qty,
      unitPrice: price,
      unit: selectedProduct.unit || "Ticket",
      tripId: currentSelection.tripId || undefined,
      tripLabel: selectedTrip ? `${selectedTrip.vessel?.name || "Vessel"} (${new Date(selectedTrip.departureTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})})` : undefined
    };

    updateField("items", [...form.items, newItem]);
    
    setCurrentSelection((prev: any) => ({
      ...prev,
      quantity: "1",
    }));
    toast.success("Added to transaction");
  }

  function removeItem(itemId: string) {
    updateField("items", form.items.filter((i: any) => i.id !== itemId));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    let itemsToSubmit = [...form.items];
    if (itemsToSubmit.length === 0) {
       if (!currentSelection.productId) {
         toast.error("Please select a ticket type");
         return;
       }
       itemsToSubmit = [{
         id: "temp",
         productId: currentSelection.productId,
         productName: products.find(p => p.id === currentSelection.productId)?.name || "Ticket",
         quantity: Number(currentSelection.quantity),
         unitPrice: Number(currentSelection.unitPrice),
         unit: "Ticket",
         tripId: currentSelection.tripId
       }];
    }

    setIsSaving(true);
    try {
      const sale = await createSale({
        saleNumber: form.saleNumber,
        customer: form.customer,
        soldBy: form.soldBy,
        paymentType: form.paymentType as any,
        outletId: form.outletId || outlets[0]?.id || "",
        status: "completed",
        soldAt: new Date().toISOString(),
        tenantId: activeTenant?.id || "",
        items: itemsToSubmit.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          tripId: item.tripId,
          routeId: routeId || undefined,
          customer: form.customer
        }))
      }, apiPath);

      setCreatedSale(sale);
      await onCreated(sale);
      toast.success("Transaction authorized successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create sale.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[640px] p-0 overflow-hidden bg-white border-none shadow-2xl rounded-3xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Issue New Sale</DialogTitle>
          <DialogDescription>Terminal for issuing ferry tickets and processing sales.</DialogDescription>
        </DialogHeader>
        {isLoadingResources ? (
          <div className="h-[700px] flex items-center justify-center bg-slate-50/50 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
              <p className="text-sm font-bold text-slate-400 animate-pulse tracking-widest uppercase">Initializing POS Terminal...</p>
            </div>
          </div>
        ) : createdSale ? (
          <div className="flex flex-col items-center justify-center min-h-[600px] p-8 sm:p-12 bg-white text-center animate-in fade-in zoom-in duration-500">
            <div className="relative mb-8">
              <div className="absolute -inset-4 bg-green-500/10 rounded-full blur-2xl animate-pulse" />
              <div className="relative h-20 w-20 rounded-full bg-green-50 flex items-center justify-center border border-green-100 shadow-sm">
                <CheckCircle2 className="h-10 w-10 text-green-500" />
              </div>
            </div>
            
            <div className="space-y-2 mb-10">
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Transaction Complete</h2>
              <p className="text-slate-500 font-medium">
                Sale <span className="text-primary font-bold">#{createdSale.saleNumber}</span> has been authorized.
              </p>
            </div>

            <div className="w-full max-w-sm bg-slate-50 rounded-2xl p-6 border border-slate-100 shadow-sm mb-10">
               <ReceiptView sale={createdSale} />
            </div>

            <div className="w-full max-w-sm">
              <Button onClick={() => handleClose(false)} className="w-full h-12 rounded-xl font-bold bg-slate-900 text-white shadow-lg hover:bg-slate-800 transition-all">
                Dismiss and Return
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="relative flex flex-col h-full max-h-[90vh]">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-20">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-slate-900 flex items-center justify-center shadow-md">
                  <Ticket className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Issue New Sale
                  </h1>
                  <p className="text-xs font-medium text-slate-500">
                    POS Terminal &bull; {activeTenant?.name || "Standard"} Session
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">System Status</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-xs font-bold text-green-600">Online</span>
                  </div>
                </div>
                <Button variant="ghost" size="icon" type="button" onClick={() => handleClose(false)} className="rounded-full h-8 w-8 text-slate-400 hover:text-slate-900">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">
              <div className="md:col-span-7 p-8 space-y-8 overflow-y-auto custom-scrollbar border-r border-slate-100">
                <section className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                      <Users className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">Ticket Configuration</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Passenger Type</Label>
                      <ToggleGroup 
                        type="single" 
                        value={passengerType} 
                        onValueChange={(val) => val && setPassengerType(val)}
                        className="w-full bg-slate-50 p-1 rounded-xl border border-slate-200"
                      >
                        <ToggleGroupItem value="Adult" className="flex-1 h-10 rounded-lg data-[state=on]:bg-white data-[state=on]:text-slate-900 data-[state=on]:shadow-sm font-bold text-xs text-slate-500 transition-all">
                          Adult
                        </ToggleGroupItem>
                        <ToggleGroupItem value="Child" className="flex-1 h-10 rounded-lg data-[state=on]:bg-white data-[state=on]:text-slate-900 data-[state=on]:shadow-sm font-bold text-xs text-slate-500 transition-all">
                          Child
                        </ToggleGroupItem>
                        <ToggleGroupItem value="Car" className="flex-1 h-10 rounded-lg data-[state=on]:bg-white data-[state=on]:text-slate-900 data-[state=on]:shadow-sm font-bold text-xs text-slate-500 transition-all">
                          Vehicle
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </div>

                    <div className="space-y-3">
                      <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Travel Class</Label>
                      <ToggleGroup 
                        type="single" 
                        value={ticketClass} 
                        onValueChange={(val) => val && setTicketClass(val)}
                        className="w-full bg-slate-50 p-1 rounded-xl border border-slate-200"
                      >
                        <ToggleGroupItem value="General" className="flex-1 h-10 rounded-lg data-[state=on]:bg-white data-[state=on]:text-slate-900 data-[state=on]:shadow-sm font-bold text-xs text-slate-500 transition-all">
                          General
                        </ToggleGroupItem>
                        <ToggleGroupItem value="VIP" className="flex-1 h-10 rounded-lg data-[state=on]:bg-white data-[state=on]:text-slate-900 data-[state=on]:shadow-sm font-bold text-xs text-slate-500 transition-all">
                          VIP
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Terminal Route</Label>
                    <Select value={routeId} onValueChange={setRouteId}>
                      <SelectTrigger className="h-12 bg-white border-slate-200 rounded-xl px-4 font-semibold text-slate-700 shadow-sm focus:ring-2 focus:ring-primary/20 transition-all">
                        <SelectValue placeholder="Select departure route" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                        <SelectItem value="ft-lungi" className="rounded-lg h-10 font-semibold text-slate-700">Freetown to Lungi</SelectItem>
                        <SelectItem value="lungi-ft" className="rounded-lg h-10 font-semibold text-slate-700">Lungi to Freetown</SelectItem>
                        <SelectItem value="route-ab-lg" className="rounded-lg h-10 font-semibold text-slate-700">Aberdeen to Lungi</SelectItem>
                        <SelectItem value="route-lg-ab" className="rounded-lg h-10 font-semibold text-slate-700">Lungi to Aberdeen</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-12 gap-4 items-end bg-slate-50/50 p-4 rounded-2xl border border-slate-100 border-dashed">
                    <div className="col-span-3 space-y-2">
                      <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Qty</Label>
                      <Input type="number" min={1} value={currentSelection.quantity} onChange={(e) => updateSelection("quantity", e.target.value)} className="h-12 bg-white border-slate-200 rounded-xl px-4 font-bold text-lg text-center tabular-nums shadow-sm" />
                    </div>
                    <div className="col-span-5 space-y-2">
                      <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Fare (SLE)</Label>
                      <div className="relative">
                        <Input type="number" min={0} step="0.01" value={currentSelection.unitPrice} onChange={(e) => updateSelection("unitPrice", e.target.value)} className="h-12 bg-white border-slate-200 rounded-xl pl-12 font-bold text-lg tabular-nums shadow-sm" />
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[10px] uppercase">SLE</div>
                      </div>
                    </div>
                    <div className="col-span-4">
                      <Button type="button" onClick={addItem} disabled={!currentSelection.productId} className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md">
                        <Plus className="h-4 w-4" /> Add Item
                      </Button>
                    </div>
                  </div>
                </section>

                {form.items.length > 0 && (
                  <section className="space-y-4 pt-6 border-t-2 border-dashed border-slate-100">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <ShoppingCart className="h-4 w-4 text-orange-500" />
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Order Items ({form.items.length})</h4>
                      </div>
                    </div>
                    
                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                      {form.items.map((item: any) => (
                        <div key={item.id} className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all group">
                          <div className="flex items-center gap-4">
                            <div className="h-9 w-9 rounded-lg bg-slate-50 flex items-center justify-center font-bold text-primary text-xs border border-slate-100">{item.quantity}x</div>
                            <div className="space-y-0.5">
                              <p className="text-[13px] font-bold text-slate-900 leading-tight">{item.productName}</p>
                              <p className="text-[10px] font-medium text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3" /> {item.tripLabel || "Transit"}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <p className="text-[13px] font-bold text-slate-900 tabular-nums">SLE {(item.quantity * item.unitPrice).toLocaleString()}</p>
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="h-8 w-8 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <div className="md:col-span-5 p-8 space-y-8 bg-slate-50/50 border-l border-slate-100 relative overflow-y-auto">
                <section className="relative space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">Payment & Terminal</h3>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Gate / Station</Label>
                      <Select value={form.outletId} onValueChange={(val) => updateField("outletId", val)} disabled={lockOutlet}>
                        <SelectTrigger className="h-12 bg-white border-slate-200 rounded-xl px-4 font-semibold text-slate-700 shadow-sm">
                          <SelectValue placeholder="Select Gate" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                          {outlets.map((outlet) => (
                            <SelectItem key={outlet.id} value={outlet.id} className="rounded-lg h-10 font-semibold text-slate-700">{outlet.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Payment Method</Label>
                      <Select value={form.paymentType} onValueChange={(val: any) => updateField("paymentType", val)}>
                        <SelectTrigger className="h-12 bg-white border-slate-200 rounded-xl px-4 font-semibold text-slate-700 shadow-sm">
                          <SelectValue placeholder="Select Payment Type" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200 shadow-xl">
                          <SelectItem value="CASH" className="rounded-lg h-10 font-semibold text-slate-700">Cash</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="relative mt-8">
                    <div className="bg-slate-900 rounded-2xl p-6 shadow-xl border border-slate-800 overflow-hidden">
                      <div className="relative space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white/5 rounded-full border border-white/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            <span className="text-[9px] font-bold text-white/70 uppercase tracking-wider">Order Summary</span>
                          </div>
                          <Receipt className="h-4 w-4 text-white/30" />
                        </div>

                        <div className="space-y-1">
                          <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Total Amount</p>
                          <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-bold text-white tracking-tight tabular-nums">
                              {estimatedTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-sm font-bold text-primary/80">SLE</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 pt-4">
                    <Button type="submit" disabled={isSaving || (form.items.length === 0 && !currentSelection.productId)} className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-xl shadow-lg font-bold uppercase tracking-wider text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-2">
                      {isSaving ? "Authorizing..." : "Complete Transaction"}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => handleClose(false)} disabled={isSaving} className="w-full h-10 rounded-xl text-slate-400 font-bold text-xs hover:text-slate-600 hover:bg-slate-100 transition-all">
                      Discard Order
                    </Button>
                  </div>
                </section>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
