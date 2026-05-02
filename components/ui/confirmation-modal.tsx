"use client";

import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: "danger" | "warning" | "info";
  isLoading?: boolean;
}

export function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  variant = "danger",
  isLoading = false
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-300" 
        onClick={onClose} 
      />
      <div className="relative w-full max-w-[440px] overflow-hidden rounded-[32px] bg-white shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <div className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl",
              variant === "danger" ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
            )}>
              <AlertTriangle className="h-6 w-6" />
            </div>
            <button 
              onClick={onClose}
              className="h-10 w-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          
          <h2 className="text-[1.5rem] font-bold text-slate-900 tracking-tight leading-tight mb-2">
            {title}
          </h2>
          <p className="text-[1rem] text-slate-500 font-medium leading-relaxed">
            {description}
          </p>
        </div>
        
        <div className="flex gap-3 px-8 pb-8">
          <Button 
            variant="outline" 
            onClick={onClose} 
            className="flex-1 h-14 rounded-2xl border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
          >
            Cancel
          </Button>
          <Button 
            onClick={onConfirm}
            disabled={isLoading}
            className={cn(
              "flex-1 h-14 rounded-2xl font-bold text-white shadow-lg",
              variant === "danger" 
                ? "bg-red-600 hover:bg-red-700 shadow-red-200" 
                : "bg-blue-600 hover:bg-blue-700 shadow-blue-200"
            )}
          >
            {isLoading ? "Processing..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

