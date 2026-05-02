"use client";

import { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, User, Ship, MapPin, Receipt, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTenant } from "@/hooks/use-tenant";
import { fetchTrips, fetchProducts, createBooking } from "@/lib/client/ticketing-api";

interface BookingDialogsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'view';
  booking?: any;
  onSuccess?: () => void;
}

export function BookingDialog({ open, onOpenChange, mode, booking, onSuccess }: BookingDialogsProps) {
  const [trips, setTrips] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    tripId: '',
    items: [{ productId: '', quantity: 1 }]
  });

  const { activeTenant } = useTenant();

  useEffect(() => {
    if (open && mode === 'create' && activeTenant) {
      const loadResources = async () => {
        try {
          const [tripsData, productsList] = await Promise.all([
            fetchTrips(activeTenant.id),
            fetchProducts()
          ]);
          
          setTrips(tripsData || []);
          
          // Filter only ticket products
          setProducts(productsList.filter((p: any) => 
            p.category?.toLowerCase().includes('ticket') || 
            p.name?.toLowerCase().includes('ticket')
          ));
        } catch (e) {
          console.error("Failed to load resources:", e);
          toast.error("Failed to load trips or ticket types.");
        }
      };
      loadResources();
    }
  }, [open, mode, activeTenant]);

  const handleSubmit = async () => {
    if (!formData.customerName || !formData.tripId || formData.items.some(i => !i.productId)) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    try {
      const selectedTrip = trips.find(t => t.id === formData.tripId);
      const totalAmount = formData.items.reduce((sum, item) => {
        const p = products.find(prod => prod.id === item.productId);
        return sum + (p?.sellingPrice || 0) * item.quantity;
      }, 0);

      await createBooking({
        tripId: formData.tripId,
        customerName: formData.customerName,
        totalAmount,
        paymentType: 'cash',
        tickets: formData.items.map(item => ({
          typeId: item.productId,
          passengerName: formData.customerName, // Default to booking name for now
        }))
      });

      toast.success("Reservation confirmed and tickets issued!");
      onOpenChange(false);
      onSuccess?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create booking");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl rounded-[32px] border-none shadow-2xl p-0 overflow-hidden">
        {mode === 'create' ? (
          <div className="flex flex-col">
            <div className="bg-slate-900 p-8 text-white">
              <DialogTitle className="text-2xl font-black">New Reservation</DialogTitle>
              <DialogDescription className="text-slate-400 mt-1">
                Link a customer to a vessel trip and issue boarding passes.
              </DialogDescription>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[0.65rem] font-black uppercase text-slate-400 tracking-widest">Passenger Name</Label>
                    <Input 
                       placeholder="e.g. John Doe" 
                       className="rounded-xl border-slate-100 bg-slate-50/50"
                       value={formData.customerName}
                       onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[0.65rem] font-black uppercase text-slate-400 tracking-widest">Select Trip / Schedule</Label>
                    <Select onValueChange={(v) => setFormData({...formData, tripId: v})}>
                      <SelectTrigger className="rounded-xl border-slate-100 bg-slate-50/50">
                        <SelectValue placeholder="Choose a route" />
                      </SelectTrigger>
                      <SelectContent>
                        {trips.map(trip => (
                          <SelectItem key={trip.id} value={trip.id}>
                            {trip.route_name} ({trip.vessel_name})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[0.65rem] font-black uppercase text-slate-400 tracking-widest">Tickets & Passes</Label>
                  {formData.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <div className="flex-1">
                        <Select onValueChange={(v) => {
                          const newItems = [...formData.items];
                          newItems[idx].productId = v;
                          setFormData({...formData, items: newItems});
                        }}>
                          <SelectTrigger className="rounded-xl border-slate-100 bg-slate-50/50">
                            <SelectValue placeholder="Select ticket type" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name} - SLE {p.sellingPrice}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Input 
                        type="number" 
                        className="w-20 rounded-xl border-slate-100 bg-slate-50/50" 
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...formData.items];
                          newItems[idx].quantity = Number(e.target.value);
                          setFormData({...formData, items: newItems});
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
               <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl font-bold">Cancel</Button>
               <Button onClick={handleSubmit} disabled={loading} className="rounded-xl font-bold px-8 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200">
                 {loading ? 'Processing...' : 'Confirm Reservation'}
               </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-[80vh]">
            <div className="bg-blue-600 p-8 text-white">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] bg-white/20 px-2 py-0.5 rounded-full">Booking Active</span>
                    <span className="text-[0.65rem] font-black uppercase tracking-[0.2em] bg-white/20 px-2 py-0.5 rounded-full">#{booking?.booking_number}</span>
                  </div>
                  <DialogTitle className="text-2xl font-black">{booking?.customer_name || 'Guest Passenger'}</DialogTitle>
                </div>
                <div className="text-right">
                  <p className="text-[0.65rem] font-black uppercase text-blue-100 tracking-widest">Total Amount</p>
                  <p className="text-2xl font-black">SLE {Number(booking?.total_amount).toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              {/* Trip Details */}
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Ship className="h-3 w-3" /> Vessel Assignment
                  </h3>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-black text-slate-900">{booking?.vessel_name || 'MV Mahera'}</p>
                    <p className="text-[0.65rem] font-bold text-slate-400 uppercase mt-0.5">{booking?.route_name || 'Freetown - Tagrin'}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Clock className="h-3 w-3" /> Schedule
                  </h3>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-black text-slate-900">{booking?.departure_time ? new Date(booking.departure_time).toLocaleTimeString() : '09:00 AM'}</p>
                    <p className="text-[0.65rem] font-bold text-slate-400 uppercase mt-0.5">{booking?.departure_time ? new Date(booking.departure_time).toLocaleDateString() : 'Today'}</p>
                  </div>
                </div>
              </div>

              {/* Passenger Manifest / Tickets */}
              <div className="space-y-4">
                <h3 className="text-[0.7rem] font-black text-slate-400 uppercase tracking-widest">Passenger Manifest & Validation</h3>
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="flex items-center justify-between p-4 border rounded-2xl border-slate-100 hover:bg-slate-50/50 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                          <User className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">Passenger {i}</p>
                          <p className="text-[0.65rem] font-bold text-slate-400 uppercase">Ticket: #TK-00{booking?.id?.slice(0,4)}-{i}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                         {i === 1 ? (
                           <span className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-[0.6rem] font-black uppercase">
                             <CheckCircle2 className="h-3 w-3" /> Validated
                           </span>
                         ) : (
                           <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-50 text-slate-400 rounded-full text-[0.6rem] font-black uppercase">
                             <Clock className="h-3 w-3" /> Pending Gate
                           </span>
                         )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-between gap-3">
               <Button variant="outline" className="rounded-xl font-bold border-slate-200">
                 <Receipt className="h-4 w-4 mr-2" /> Print Manifest
               </Button>
               <Button onClick={() => onOpenChange(false)} className="rounded-xl font-bold px-8 bg-slate-900 text-white hover:bg-slate-800">
                 Done
               </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
