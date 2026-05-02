"use client";

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  ChevronRight,
  CalendarDays,
  AlertCircle,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/use-tenant';
import { fetchTrips, createTrip, fetchVessels } from '@/lib/client/ticketing-api';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function ToursPage() {
  const { activeTenant } = useTenant();
  const [tours, setTours] = useState<any[]>([]);
  const [guides, setGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newTour, setNewTour] = useState({ 
    routeName: '', 
    departureTime: '', 
    vesselId: '', 
    capacity: 0 
  });

  const loadData = async () => {
    try {
      setLoading(true);
      // We reuse fetchTrips but in the context of Tours
      const [tripsData, vesselsData] = await Promise.all([
        fetchTrips(activeTenant?.id),
        fetchVessels(activeTenant?.id) // Vessels act as "Resources/Guides/Teams" for Tacugama
      ]);
      setTours(tripsData);
      setGuides(vesselsData);
    } catch (err) {
      toast.error("Failed to load tour programs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTenant]);

  const handleCreate = async () => {
    if (!newTour.routeName || !newTour.departureTime || newTour.capacity <= 0) {
      toast.error("Please fill in all required fields");
      return;
    }
    try {
      await createTrip({
        ...newTour,
        tenantId: activeTenant?.id || ""
      });
      toast.success("Tour program published to schedule");
      setIsAdding(false);
      setNewTour({ routeName: '', departureTime: '', vesselId: '', capacity: 0 });
      loadData();
    } catch (err) {
      toast.error("Failed to create tour program");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'boarding': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'departed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'arrived': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'cancelled': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-50 text-slate-500 border-slate-100';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <PageHeader
        title="Tour Programs & Expeditions"
        description="Manage guided sanctuary walks, wildlife expeditions, and educational programs."
        actions={
          <Button onClick={() => setIsAdding(true)} size="sm" className="rounded-xl font-bold shadow-lg shadow-primary/20 bg-emerald-600 hover:bg-emerald-700 border-none">
            <Plus className="h-4 w-4 mr-2" /> New Tour Slot
          </Button>
        }
      />

      {isAdding && (
        <div className="bg-white p-8 rounded-[40px] border-2 border-emerald-500/10 shadow-2xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 italic">Configure Tour Expedition</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Define experience and visitor capacity</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-2">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">Tour Experience</label>
              <input 
                type="text" 
                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                placeholder="e.g. Morning Sanctuary Walk"
                value={newTour.routeName}
                onChange={(e) => setNewTour({...newTour, routeName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">Start Date & Time</label>
              <input 
                type="datetime-local" 
                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                value={newTour.departureTime}
                onChange={(e) => setNewTour({...newTour, departureTime: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">Lead Guide / Team</label>
              <select 
                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all appearance-none"
                value={newTour.vesselId}
                onChange={(e) => {
                  const guide = guides.find(g => g.id === e.target.value);
                  setNewTour({
                    ...newTour, 
                    vesselId: e.target.value,
                    capacity: guide ? guide.capacity : newTour.capacity
                  });
                }}
              >
                <option value="">Select Resource</option>
                {guides.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest ml-1">Group Capacity</label>
              <input 
                type="number" 
                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                placeholder="Max visitors"
                value={newTour.capacity || ''}
                onChange={(e) => setNewTour({...newTour, capacity: parseInt(e.target.value) || 0})}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-10">
            <Button variant="ghost" onClick={() => setIsAdding(false)} className="rounded-2xl font-black text-xs uppercase tracking-widest">Discard</Button>
            <Button onClick={handleCreate} className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black px-10 text-xs uppercase tracking-widest shadow-xl shadow-emerald-600/20">Publish Tour</Button>
          </div>
        </div>
      )}

      {/* Tour Schedule Feed */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-emerald-600" />
            <h2 className="text-xl font-black text-slate-900 italic tracking-tight">Expedition Schedule</h2>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-xl font-bold bg-white text-emerald-700 border-emerald-100">Live View</Button>
            <Button variant="outline" size="sm" className="rounded-xl font-bold bg-white text-slate-400 border-slate-100">Planning</Button>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-4 text-emerald-300 italic font-bold">
            <div className="h-10 w-10 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
            Synchronizing Tour Registry...
          </div>
        ) : tours.length === 0 ? (
          <div className="py-20 bg-white rounded-[40px] border border-dashed border-slate-200 flex flex-col items-center gap-4">
             <AlertCircle className="h-12 w-12 text-slate-200" />
             <p className="text-slate-400 font-bold italic">No active tour programs scheduled.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {tours.map((tour) => {
              const depDate = new Date(tour.departure_time);
              const occupancy = Math.round((tour.booked_count / tour.capacity) * 100);
              
              return (
                <div key={tour.id} className="group bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
                  {/* Status Indicator */}
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500 group-hover:w-2 transition-all" />
                  
                  {/* Time Block */}
                  <div className="flex flex-col items-center justify-center min-w-[100px] py-2 px-4 rounded-2xl bg-emerald-50/30">
                    <span className="text-[0.65rem] font-black text-emerald-600 uppercase tracking-widest">{format(depDate, 'EEE')}</span>
                    <span className="text-xl font-black text-slate-900">{format(depDate, 'HH:mm')}</span>
                    <span className="text-[0.6rem] font-bold text-slate-500 uppercase">{format(depDate, 'MMM dd')}</span>
                  </div>

                  {/* Tour Experience Info */}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-emerald-600" />
                      <h4 className="text-lg font-black text-slate-900 tracking-tight">{tour.route_name}</h4>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                      <span className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5" /> {tour.vessel_name || 'Unassigned Guide'}</span>
                      <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {tour.capacity} Group Limit</span>
                    </div>
                  </div>

                  {/* Group Filling Bar */}
                  <div className="w-full md:w-48 space-y-2">
                    <div className="flex justify-between text-[0.65rem] font-black uppercase tracking-widest">
                      <span className="text-slate-400">Group Size</span>
                      <span className={cn(occupancy > 90 ? "text-rose-500" : "text-emerald-600")}>{occupancy}% Full</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-1000", occupancy > 90 ? "bg-rose-500" : "bg-emerald-500")} 
                        style={{ width: `${occupancy}%` }} 
                      />
                    </div>
                    <p className="text-[0.6rem] font-bold text-slate-400 text-center italic">{tour.booked_count} visitors registered</p>
                  </div>

                  {/* Status & Action */}
                  <div className="flex items-center gap-4">
                    <span className={cn(
                      "px-4 py-1.5 rounded-full text-[0.65rem] font-black uppercase tracking-widest shadow-sm border",
                      getStatusColor(tour.status)
                    )}>
                      {tour.status}
                    </span>
                    <Button variant="ghost" size="icon" className="rounded-xl hover:bg-emerald-50 transition-colors">
                      <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-emerald-500" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
