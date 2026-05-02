"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Calendar, 
  Clock, 
  MapPin, 
  Ship, 
  Users, 
  ArrowRight,
  ChevronRight,
  MoreVertical,
  CalendarDays,
  AlertCircle,
  Ticket,
  TrendingUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/use-tenant';
import { fetchTrips, createTrip, fetchVessels, deleteTrip, updateTrip } from '@/lib/client/ticketing-api';
import { Trash2, Eye, Pencil } from 'lucide-react';
import { ActionIconButtons, RecordDialog, type RecordField } from '@/components/record-actions';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { PageIntro, MetricGrid, MetricCard, type MetricTone, SurfacePanel, SurfaceHeader, EmptySurface, InfoChip } from '@/components/page-system';
import { ConfirmationModal } from '@/components/ui/confirmation-modal';

export default function TripsPage() {
  const { activeTenant } = useTenant();
  const [trips, setTrips] = useState<any[]>([]);
  const [vessels, setVessels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [tripToDelete, setTripToDelete] = useState<any>(null);

  const [tripDialogMode, setTripDialogMode] = useState<"view" | "edit" | "create" | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);
  const [tripDraft, setTripDraft] = useState<any>(null);

  const isFerry = activeTenant?.id === 'ferry';
  const labelSubject = isFerry ? 'Voyage' : 'Tour';
  const assetLabel = isFerry ? 'Vessel' : 'Guide';

  const loadData = async () => {
    try {
      setLoading(true);
      const [tripsData, vesselsData] = await Promise.all([
        fetchTrips(activeTenant?.id),
        fetchVessels(activeTenant?.id)
      ]);
      setTrips(tripsData);
      setVessels(vesselsData);
    } catch (err) {
      toast.error("Failed to load schedule data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTenant]);

  const handleDelete = async () => {
    if (!tripToDelete) return;
    try {
      setIsDeleting(true);
      await deleteTrip(tripToDelete.id);
      toast.success(`${labelSubject} removed`);
      setTripToDelete(null);
      loadData();
    } catch (err) {
      toast.error(`Failed to delete ${labelSubject.toLowerCase()}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const openTripDialog = (mode: "view" | "edit", trip: any) => {
    setSelectedTrip(trip);
    setTripDraft({
        id: trip.id,
        routeName: trip.route_name,
        vesselId: trip.vessel_id || "",
        vesselName: trip.vessel_name,
        capacity: trip.capacity,
        status: trip.status,
        departureDate: trip.departureDate || (trip.departure_date ? trip.departure_date.split('T')[0] : ""),
        departureTime: trip.departureTime || trip.departure_time || ""
    });
    setTripDialogMode(mode);
  };

  const openCreateDialog = () => {
    setSelectedTrip(null);
    setTripDraft({
        routeName: '',
        vesselId: '',
        vesselName: '',
        capacity: 100,
        status: 'scheduled',
        departureDate: new Date().toISOString().split('T')[0],
        departureTime: '08:00:00'
    });
    setTripDialogMode("create");
  };

  const handleUpdate = async () => {
    if (!tripDraft || !selectedTrip) return;
    try {
      setLoading(true);
      await updateTrip(tripDraft);
      toast.success(`${labelSubject} updated`);
      setTripDialogMode(null);
      loadData();
    } catch (err) {
      toast.error(`Failed to update ${labelSubject.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!tripDraft || !tripDraft.routeName || !tripDraft.departureDate) {
      toast.error("Please fill in all required fields");
      return;
    }
    try {
      setLoading(true);
      await createTrip({
        ...tripDraft,
        departureTime: tripDraft.departureTime || '08:00:00',
        tenantId: activeTenant?.id || ""
      });
      toast.success(`${labelSubject} added to schedule`);
      setTripDialogMode(null);
      loadData();
    } catch (err) {
      toast.error(`Failed to create ${labelSubject.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const tripFields: RecordField[] = (tripDialogMode === "edit" || tripDialogMode === "create") && tripDraft
    ? [
        { key: "routeName", label: "Route Name", value: tripDraft.routeName },
        { key: "vesselId", label: assetLabel, value: tripDraft.vesselId, type: "select", options: vessels.map(v => ({ label: v.name, value: v.id })) },
        { key: "capacity", label: "Capacity", value: tripDraft.capacity, type: "number" },
        { key: "status", label: "Status", value: tripDraft.status, type: "select", options: [
            { label: "Scheduled", value: "scheduled" },
            { label: "Boarding", value: "boarding" },
            { label: "Departed", value: "departed" },
            { label: "Arrived", value: "arrived" },
            { label: "Cancelled", value: "cancelled" }
        ]}
      ]
    : selectedTrip
      ? [
          { key: "routeName", label: "Route Name", value: selectedTrip.route_name || selectedTrip.routeName },
          { key: "vesselName", label: assetLabel, value: selectedTrip.vessel_name || selectedTrip.vesselName },
          { key: "capacity", label: "Capacity", value: selectedTrip.capacity },
          { key: "status", label: "Status", value: (selectedTrip.status || 'scheduled').toUpperCase() }
        ]
      : [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-700';
      case 'boarding': return 'bg-amber-100 text-amber-700';
      case 'departed': return 'bg-indigo-100 text-indigo-700';
      case 'arrived': return 'bg-green-100 text-green-700';
      case 'cancelled': return 'bg-rose-100 text-rose-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="flex flex-col gap-8 py-4 animate-in fade-in duration-500">
      <PageIntro
        eyebrow={<><CalendarDays className="h-3 w-3 mr-1" /> Real-time Logistics</>}
        title={`${labelSubject} Schedule`}
        description={`Command and control operational windows and manifest capacity for ${activeTenant?.name || 'the platform'}.`}
        actions={
          <Button onClick={openCreateDialog} size="sm" className="h-11 px-6 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-xl shadow-blue-600/10 transition-all">
            <Plus className="h-4 w-4 mr-2" /> Publish {labelSubject}
          </Button>
        }
      />

      {/* Quick Stats Summary */}
      {!loading && (
        <MetricGrid>
          <MetricCard 
            label={`Active ${labelSubject}s`} 
            value={trips.length} 
            icon={<CalendarDays />} 
            tone="blue" 
            footer="Currently in rotation"
          />
          <MetricCard 
            label="Total Capacity" 
            value={trips.reduce((acc, t) => acc + (t.capacity || 0), 0)} 
            icon={<Users />} 
            tone="purple" 
            footer="Manifest seats authorized"
          />
          <MetricCard 
            label="Bookings Confirmed" 
            value={trips.reduce((acc, t) => acc + (Number(t.booked_count || 0)), 0)} 
            icon={<Ticket />} 
            tone="green" 
            footer="Boarding passes issued"
          />
        </MetricGrid>
      )}



      {/* Schedule Feed */}
      <SurfacePanel className="p-0 overflow-hidden">
        <SurfaceHeader 
          title="Operational Stream"
          description="Authorized operational windows and manifest capacities."
          meta={
            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
              <button className="px-5 py-2 rounded-lg text-[0.7rem] font-bold uppercase tracking-widest bg-white text-slate-900 shadow-sm border border-slate-200">Today</button>
              <button className="px-5 py-2 rounded-lg text-[0.7rem] font-bold uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors">Manifest History</button>
            </div>
          }
        />

        <div className="p-6">
          {loading ? (
            <div className="py-24 flex flex-col items-center gap-6">
              <div className="relative h-12 w-12">
                <div className="absolute inset-0 rounded-full border-2 border-slate-100" />
                <div className="absolute inset-0 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              </div>
              <p className="text-slate-400 font-bold text-[0.7rem] uppercase tracking-widest">Syncing Operational Manifest...</p>
            </div>
          ) : trips.length === 0 ? (
            <EmptySurface 
              icon={<AlertCircle className="h-8 w-8 text-slate-300" />}
              title="Schedule is Empty"
              description={`No operational windows have been authorized for this period for ${activeTenant?.name}.`}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
            {trips.map((trip) => {
              // Create a robust date object
              let safeDate = new Date();
              try {
                if (trip.departureDate && trip.departureTime) {
                  const dateStr = trip.departureDate.split('T')[0];
                  const timeStr = trip.departureTime;
                  const combined = new Date(`${dateStr}T${timeStr}`);
                  if (!isNaN(combined.getTime())) {
                    safeDate = combined;
                  }
                } else if (trip.departureDate) {
                  const d = new Date(trip.departureDate);
                  if (!isNaN(d.getTime())) safeDate = d;
                }
              } catch (e) {
                console.error("Date parsing error for trip:", trip.id, e);
              }
              
              const occupancy = Math.round((trip.booked_count / (trip.capacity || 100)) * 100);
              
              return (
                <div key={trip.id} className="group bg-white p-6 rounded-[24px] border border-slate-100 hover:border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    {/* Time Block */}
                    <div className="flex flex-col items-center justify-center min-w-[100px] py-4 px-4 rounded-[18px] bg-slate-50 text-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-all">
                      <span className="text-[0.65rem] font-bold opacity-40 uppercase tracking-widest mb-1">{format(safeDate, 'EEE')}</span>
                      <span className="text-xl font-bold tracking-tighter mb-1">{format(safeDate, 'HH:mm')}</span>
                      <span className="text-[0.65rem] font-bold opacity-60 uppercase tracking-tight">{format(safeDate, 'MMM dd')}</span>
                    </div>
  
                    {/* Route Info */}
                    <div className="flex-1 space-y-3">
                      <div className="space-y-1 text-center md:text-left">
                        <div className="flex items-center justify-center md:justify-start gap-2">
                          <MapPin className="h-4 w-4 text-primary shrink-0" />
                          <h4 className="text-xl font-bold text-slate-900 tracking-tight">{trip.route_name}</h4>
                        </div>
                        <div className="flex items-center justify-center md:justify-start gap-5 text-[0.7rem] font-bold text-slate-400 uppercase tracking-widest pl-0 md:pl-6 mt-2">
                          <span className="flex items-center gap-2">
                             {isFerry ? <Ship className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />} 
                             {trip.vessel_name || (isFerry ? 'No Vessel' : 'No Guide')}
                          </span>
                          <span className="flex items-center gap-2"><Ticket className="h-3.5 w-3.5" /> {trip.capacity} Seats</span>
                        </div>
                      </div>
                    </div>
  
                    {/* Capacity Section */}
                    <div className="w-full md:w-56 space-y-3">
                      <div className="flex justify-between items-end px-1">
                        <div className="space-y-0.5">
                          <p className="text-[0.6rem] font-bold text-slate-400 uppercase tracking-widest">Occupancy</p>
                          <p className={cn("text-lg font-black tracking-tight leading-none", occupancy > 90 ? "text-rose-500" : "text-primary")}>
                            {occupancy}%
                          </p>
                        </div>
                        <div className="text-right space-y-0.5">
                          <p className="text-[0.6rem] font-bold text-slate-400 uppercase tracking-widest">Bookings</p>
                          <p className="text-lg font-black text-slate-900 tracking-tight leading-none">{trip.booked_count}</p>
                        </div>
                      </div>
                      
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full rounded-full transition-all duration-1000 ease-out", occupancy > 90 ? "bg-rose-500" : "bg-primary")} 
                          style={{ width: `${occupancy}%` }} 
                        />
                      </div>
                    </div>
  
                    {/* Status & Actions */}
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "px-5 py-2 rounded-xl text-[0.65rem] font-black uppercase tracking-widest shadow-sm border",
                        trip.status === 'scheduled' ? "bg-blue-50 text-blue-700 border-blue-100" :
                        trip.status === 'boarding' ? "bg-amber-50 text-amber-700 border-amber-100" :
                        trip.status === 'departed' ? "bg-indigo-50 text-indigo-700 border-indigo-100" :
                        trip.status === 'arrived' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                        "bg-slate-50 text-slate-700 border-slate-100"
                      )}>
                        {trip.status}
                      </div>
                      
                      <ActionIconButtons
                        label={`${labelSubject} ${trip.route_name}`}
                        onView={() => openTripDialog("view", trip)}
                        onEdit={() => openTripDialog("edit", trip)}
                        onDelete={() => setTripToDelete(trip)}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </SurfacePanel>

      <ConfirmationModal
        isOpen={!!tripToDelete}
        onClose={() => setTripToDelete(null)}
        onConfirm={handleDelete}
        title={`Delete ${labelSubject}`}
        description={`Are you sure you want to remove this ${labelSubject.toLowerCase()}? This action cannot be undone and will affect all related manifests.`}
        confirmLabel={`Delete ${labelSubject}`}
        isLoading={isDeleting}
        variant="danger"
      />

      <RecordDialog
        open={tripDialogMode !== null}
        onOpenChange={(open) => {
          if (!open) setTripDialogMode(null);
        }}
        mode={tripDialogMode || "view"}
        title={`${tripDialogMode === "edit" ? "Edit" : tripDialogMode === "create" ? "Publish" : "View"} ${labelSubject}`}
        description={`${tripDialogMode === "edit" ? "Modify" : tripDialogMode === "create" ? "Authorize a new" : "Review"} the operational parameters for this ${labelSubject.toLowerCase()}.`}
        fields={tripFields}
        onFieldChange={(key, value) => {
          if (key === "vesselId") {
            const vessel = vessels.find(v => v.id === value);
            setTripDraft({ ...tripDraft, vesselId: value, vesselName: vessel ? vessel.name : (tripDraft.vesselName || '') });
          } else {
            setTripDraft({ ...tripDraft, [key]: value });
          }
        }}
        onSubmit={tripDialogMode === "create" ? handleCreate : handleUpdate}
        submitLabel={tripDialogMode === "create" ? `Authorize ${labelSubject}` : `Update ${labelSubject}`}
      />
    </div>
  );
}
