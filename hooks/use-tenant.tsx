"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Tenant } from '@/lib/types';

interface TenantContextType {
  activeTenant: Tenant | null;
  setActiveTenant: (tenant: Tenant) => void;
  isLoading: boolean;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [activeTenant, setActiveTenantState] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load from local storage or fetch from API
  useEffect(() => {
    const savedTenant = localStorage.getItem('activeTenant');
    if (savedTenant) {
      setActiveTenantState(JSON.parse(savedTenant));
    }
    setIsLoading(false);
  }, []);

  const setActiveTenant = (tenant: Tenant) => {
    setActiveTenantState(tenant);
    localStorage.setItem('activeTenant', JSON.stringify(tenant));
  };

  // Sync with URL slug if present
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const path = window.location.pathname;
    const tenants = [
      { id: 'ferry', slug: 'ferry', name: 'Great Scarcies Ferry' },
      { id: 'tacugama', slug: 'tacugama', name: 'Tacugama' }
    ];

    const slugInPath = tenants.find(t => path.includes(`/${t.slug}/`));
    if (slugInPath && activeTenant?.id !== slugInPath.id) {
      // Find full tenant object if possible, otherwise use partial
      setActiveTenant(slugInPath as Tenant);
    }
  }, [activeTenant?.id]);

  return (
    <TenantContext.Provider value={{ activeTenant, setActiveTenant, isLoading }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}

