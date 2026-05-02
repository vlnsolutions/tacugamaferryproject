import type { ReactNode } from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between py-4">
      <div className="flex-1 space-y-2">
        {eyebrow ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/[0.06] px-3 py-1 text-[0.65rem] font-black uppercase tracking-[0.15em] text-primary ring-1 ring-inset ring-primary/10">
            {eyebrow}
          </div>
        ) : null}
        <div className="space-y-1">
          <h1 className="text-[1.8rem] font-black tracking-[-0.03em] text-slate-950 leading-tight">
            {title}
          </h1>
          <p className="max-w-[600px] text-[0.95rem] text-slate-500/90 font-medium leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {actions ? (
        <div className="flex shrink-0 items-center gap-3 self-start lg:self-center">
          {actions}
        </div>
      ) : null}
    </section>
  );
}

export function MetricGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5", className)}>{children}</section>;
}

export type MetricTone = 'blue' | 'green' | 'purple' | 'amber' | 'red' | 'slate';

export function MetricCard({
  label,
  value,
  icon,
  footer,
  tone = 'blue',
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  icon: ReactNode;
  footer?: ReactNode;
  tone?: MetricTone;
  className?: string;
}) {
  const tones: Record<MetricTone, { bg: string; iconBg: string; text: string; icon: string; border: string }> = {
    blue: { bg: 'bg-gradient-to-br from-blue-50/50 to-indigo-50/30', iconBg: 'bg-blue-600', text: 'text-blue-800', icon: 'text-white', border: 'border-blue-100/50' },
    green: { bg: 'bg-gradient-to-br from-emerald-50/50 to-teal-50/30', iconBg: 'bg-emerald-600', text: 'text-emerald-800', icon: 'text-white', border: 'border-emerald-100/50' },
    purple: { bg: 'bg-gradient-to-br from-violet-50/50 to-purple-50/30', iconBg: 'bg-violet-600', text: 'text-violet-800', icon: 'text-white', border: 'border-violet-100/50' },
    amber: { bg: 'bg-gradient-to-br from-amber-50/50 to-orange-50/30', iconBg: 'bg-amber-600', text: 'text-amber-800', icon: 'text-white', border: 'border-amber-100/50' },
    red: { bg: 'bg-gradient-to-br from-rose-50/50 to-red-50/30', iconBg: 'bg-rose-600', text: 'text-rose-800', icon: 'text-white', border: 'border-rose-100/50' },
    slate: { bg: 'bg-gradient-to-br from-slate-50/50 to-slate-100/30', iconBg: 'bg-slate-600', text: 'text-slate-800', icon: 'text-white', border: 'border-slate-100/50' },
  };

  const style = tones[tone];

  return (
    <div className={cn("group relative flex flex-col p-5 rounded-[20px] border bg-white shadow-sm transition-all duration-300 hover:shadow-md overflow-hidden", style.border, className)}>
      <div className={cn("absolute inset-0 opacity-[0.3]", style.bg)} />
      
      <div className="relative z-10 flex items-start gap-4">
        <div className={cn("h-10 w-10 flex items-center justify-center rounded-xl shrink-0 shadow-sm", style.iconBg, style.icon)}>
          <div className="h-5 w-5">{icon}</div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[0.7rem] font-bold text-slate-500/70 uppercase tracking-wider mb-0.5">{label}</p>
          <span className={cn("text-[1.35rem] font-black leading-tight tracking-tight block truncate", style.text)}>
            {value}
          </span>
          {footer && (
            <p className="mt-1 text-[0.72rem] font-bold text-slate-400/80 tracking-tight">{footer}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function SurfacePanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative flex flex-col bg-white rounded-[20px] border border-slate-100 shadow-sm", className)}>
      {children}
    </section>
  );
}

export function SurfaceHeader({
  title,
  description,
  meta,
}: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 py-5 px-6 border-b border-slate-50 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-0.5">
        <h3 className="text-[1.15rem] font-black tracking-tight text-slate-900">{title}</h3>
        {description ? <p className="text-[0.88rem] font-medium text-slate-500/70 leading-relaxed max-w-[500px]">{description}</p> : null}
      </div>
      {meta ? <div className="flex flex-wrap items-center gap-2">{meta}</div> : null}
    </div>
  );
}

export function InfoChip({ children, dotClassName }: { children: ReactNode; dotClassName?: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/10 bg-primary/[0.04] px-3 py-1 text-[0.75rem] font-bold tracking-tight text-primary">
      <span className={cn("h-1.5 w-1.5 rounded-full bg-primary", dotClassName)} />
      {children}
    </div>
  );
}

export function EmptySurface({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: ReactNode;
  description: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-slate-100 bg-slate-50/30 px-6 py-16 text-center group">
      <div className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-white text-primary shadow-sm border border-slate-100">
        <div className="h-7 w-7">{icon}</div>
      </div>
      <h3 className="mt-5 text-[1.1rem] font-black tracking-tight text-slate-900">{title}</h3>
      <p className="mt-2 max-w-[300px] text-[0.88rem] font-medium leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}



