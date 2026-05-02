"use client";

import React, { useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Ticket as TicketIcon,
  User,
  Calendar,
  CreditCard,
  CheckCircle2,
  Clock,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/use-tenant';
import { BookingDialog } from '@/components/bookings/booking-dialogs';

export default function BookingsPage() {
  const { activeTenant } = useTenant();
  const [searchQuery, setSearchQuery] = useState('');
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogState, setDialogState] = useState<{ open: boolean; mode: 'create' | 'view'; booking: any }>({
    open: false,
    mode: 'create',
    booking: null
  });

  React.useEffect(() => {
    async function loadBookings() {
      if (!activeTenant) return;
      setLoading(true);
      try {
        const response = await fetch('/api/bookings', {
          headers: {
            'X-Tenant-Id': activeTenant.id
          }
        });
        
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}`);
        }

        const data = await response.json();
        if (data.ok) {
          setBookings(data.bookings);
        }
      } catch (error) {
        console.error("Failed to load bookings:", error);
      } finally {
        setLoading(false);
      }
    }
    loadBookings();
  }, [activeTenant]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader
        title="Reservations & Manifests"
        description={`Manage all ticketing reservations, confirmed manifests, and pending travel commitments for ${activeTenant?.name || 'the platform'}.`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-xl font-bold">
              <Download className="h-4 w-4 mr-2" /> Export
            </Button>
            <Button 
              size="sm" 
              className="rounded-xl font-bold shadow-lg shadow-primary/20"
              onClick={() => setDialogState({ open: true, mode: 'create', booking: null })}
            >
              <Plus className="h-4 w-4 mr-2" /> New Reservation
            </Button>
          </div>
        }
      />

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Reservations', value: '1,284', icon: TicketIcon, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Confirmed Travel', value: '856', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending Manifests', value: '342', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Reserved Revenue', value: 'Le 4.2M', icon: CreditCard, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-[24px] border border-slate-100 shadow-sm flex items-center gap-4">
            <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center shrink-0", stat.bg)}>
              <stat.icon className={cn("h-6 w-6", stat.color)} />
            </div>
            <div>
              <p className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
              <p className="text-xl font-black text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-[24px] border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search reservation number, passenger name, or ticket ID..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border-slate-100 bg-slate-50/50 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" className="rounded-xl font-bold flex-1 sm:flex-none">
            <Filter className="h-4 w-4 mr-2" /> Filters
          </Button>
          <Button variant="outline" className="rounded-xl font-bold flex-1 sm:flex-none">
            <Calendar className="h-4 w-4 mr-2" /> This Week
          </Button>
        </div>
      </div>

      {/* Bookings Table/List */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Reservation Ref</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Passenger</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Experience/Trip</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Travel Date</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Amount</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Manifest Status</th>
                <th className="px-6 py-4 text-[0.7rem] font-black uppercase tracking-widest text-slate-400 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                      <p className="text-sm font-bold text-slate-400 italic">Syncing with ledger...</p>
                    </div>
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                         <TicketIcon className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-400 italic">No reservations found for this period</p>
                    </div>
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
                  <tr key={booking.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900 group-hover:text-primary transition-colors">{booking.booking_number}</span>
                        <span className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-tighter">ID: {booking.id.slice(0,8)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                          <User className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-bold text-slate-700">{booking.customer_name || 'Registered Passenger'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[0.7rem] font-bold bg-slate-100 text-slate-600">
                        {booking.route_name || 'Standard'}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-medium text-slate-500">{booking.departure_time ? new Date(booking.departure_time).toLocaleDateString() : 'N/A'}</span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-sm font-black text-slate-900">Le {Number(booking.total_amount).toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1">
                        <span className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[0.65rem] font-black uppercase tracking-wider w-fit",
                          booking.booking_status === 'confirmed' ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        )}>
                          {booking.booking_status}
                        </span>
                        <span className={cn(
                          "text-[0.6rem] font-bold uppercase",
                          booking.payment_status === 'paid' ? "text-green-600" : "text-rose-500"
                        )}>
                          {booking.payment_status === 'paid' ? '• Payment Received' : '• Payment Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="rounded-xl hover:bg-white hover:shadow-md transition-all"
                        onClick={() => setDialogState({ open: true, mode: 'view', booking })}
                      >
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BookingDialog 
        open={dialogState.open}
        onOpenChange={(open) => setDialogState(prev => ({ ...prev, open }))}
        mode={dialogState.mode}
        booking={dialogState.booking}
        onSuccess={() => {
          // Re-trigger loadBookings logic if needed
        }}
      />
    </div>
  );
}

