"use client";

import { Eye, Pencil, Trash2, FileDown } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type RecordField = {
  key: string;
  label: string;
  value: string | number;
  type?: "text" | "number" | "textarea" | "date" | "radio" | "select";
  options?: { label: string; value: string }[];
};

export function ActionIconButtons({
  label,
  onView,
  onEdit,
  onDelete,
  onDownloadPDF,
}: {
  label: string;
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onDownloadPDF?: () => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
      <button
        type="button"
        onClick={onView}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-blue-50 hover:text-blue-600 active:scale-95"
        title={`View ${label}`}
      >
        <Eye className="h-4 w-4" />
      </button>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-amber-50 hover:text-amber-600 active:scale-95"
          title={`Edit ${label}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
      
      {onDownloadPDF && (
        <button
          type="button"
          onClick={onDownloadPDF}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-emerald-50 hover:text-emerald-600 active:scale-95"
          title={`Download PDF for ${label}`}
        >
          <FileDown className="h-4 w-4" />
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-all hover:bg-red-50 hover:text-red-600 active:scale-95"
          title={`Delete ${label}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function RecordDialog({
  open,
  onOpenChange,
  mode,
  title,
  description,
  fields,
  onFieldChange,
  onSubmit,
  submitLabel = "Save changes",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "view" | "edit" | "create";
  title: string;
  description: string;
  fields: RecordField[];
  onFieldChange?: (key: string, value: string) => void;
  onSubmit?: () => void;
  submitLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 rounded-2xl border-none p-0 overflow-hidden shadow-2xl">
        <div className="border-b border-slate-100 bg-white px-8 py-6 sticky top-0 z-10">
          <DialogHeader className="gap-1">
            <DialogTitle className="text-xl font-bold text-slate-900">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm font-medium text-slate-500">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="max-h-[70vh] overflow-y-auto custom-scrollbar px-8 py-8">
          {mode === "view" ? (
            <div className="flex flex-col gap-8">
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.key} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-colors hover:bg-slate-50">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {field.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{field.value}</p>
                  </div>
                ))}
              </div>
              {children && (
                <div className="w-full pt-4 border-t border-dashed border-slate-200">
                  {children}
                </div>
              )}
            </div>
          ) : (
            <form
              id="record-form"
              className="grid gap-6"
              onSubmit={(event) => {
                event.preventDefault();
                onSubmit?.();
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.key} className={cn("space-y-2", field.type === "textarea" ? "sm:col-span-2" : undefined)}>
                    <Label className="text-[11px] font-bold uppercase tracking-widest text-slate-500 ml-1">
                      {field.label}
                    </Label>
                    {field.type === "textarea" ? (
                      <textarea
                        value={String(field.value)}
                        onChange={(event) => onFieldChange?.(field.key, event.target.value)}
                        className="min-h-[120px] w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/5"
                      />
                    ) : field.type === "select" ? (
                      <select
                        value={String(field.value)}
                        onChange={(event) => onFieldChange?.(field.key, event.target.value)}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/5 appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20stroke%3D%22%236B7280%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%221.5%22%20d%3D%22m6%208%204%204%204-4%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.75rem_center] bg-no-repeat"
                      >
                        <option value="">Select option</option>
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type ?? "text"}
                        value={String(field.value)}
                        onChange={(event) => onFieldChange?.(field.key, event.target.value)}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/5"
                      />
                    )}
                  </div>
                ))}
              </div>
            </form>
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50/80 px-8 py-5">
          <DialogFooter className="sm:justify-end gap-3">
            <Button 
                type="button" 
                variant="ghost" 
                onClick={() => onOpenChange(false)}
                className="rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 font-bold h-11 px-6"
            >
              {mode === "view" ? "Close" : "Cancel"}
            </Button>
            {mode !== "view" && (
              <Button 
                form="record-form"
                type="submit"
                className="rounded-xl bg-slate-900 font-bold hover:bg-slate-800 h-11 px-8 shadow-lg transition-all active:scale-95"
              >
                {submitLabel}
              </Button>
            )}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteRecordDialog({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-xl border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[1.15rem] font-bold text-[#0f172a]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[0.9rem] font-medium text-slate-500">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction 
            className="bg-[#ef4444] text-white hover:bg-[#dc2626] border-none" 
            onClick={onConfirm}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
