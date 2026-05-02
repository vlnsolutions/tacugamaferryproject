import { appConfig } from "@/lib/env";

const stats = [
  { value: "99.9%", label: "Uptime" },
  { value: "Real-time", label: "Analytics" },
  { value: "Secure", label: "Platform" },
];

export function LoginHero() {
  return (
    <aside className="relative hidden w-1/2 overflow-hidden border-r border-white/10 bg-[#0f172a] lg:flex">
      {/* Premium Shimmer Gradient System */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(99,102,241,0.12),transparent_40%),radial-gradient(circle_at_20%_80%,rgba(79,70,229,0.08),transparent_35%),linear-gradient(180deg,#0f172a_0%,#111827_100%)]" />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.01),transparent_45%,transparent_55%,rgba(255,255,255,0.01))]" />

      <div className="relative z-10 flex min-h-dvh w-full flex-col justify-between px-14 py-16 xl:px-16">
        <div className="flex items-center gap-4">
          <div className="flex h-24 w-24 items-center justify-center rounded-[32px] bg-white shadow-[0_20px_40px_rgba(99,102,241,0.25)]">
            <img src="/UNDP_logo.jpg" alt="UNDP Logo" className="h-20 w-20 object-contain" />
          </div>
          <div>
            <p className="text-[2.1rem] font-bold tracking-[-0.03em] text-white">
              {appConfig.appName}
            </p>
          </div>
        </div>

        <div className="max-w-[540px] pb-10">
          <h2 className="max-w-[520px] text-[4rem] font-bold leading-[1.02] tracking-[-0.05em] text-white xl:text-[4.5rem]">
            Manage Tickets
            <br />
            <span className="bg-gradient-to-br from-indigo-300 via-indigo-400 to-blue-500 bg-clip-text text-transparent">
              with precision.
            </span>
          </h2>

          <p className="mt-8 max-w-[480px] text-[1.18rem] leading-[1.7] text-slate-400">
            Automate your operations with a specialized multi-tenant ticketing system. 
            Real-time validation, instant issuance, and unified platform control.
          </p>

          <div className="mt-16 flex items-start gap-10">
            {stats.map((stat, index) => (
              <div key={stat.label} className="flex items-start gap-10">
                <div>
                  <p className="text-[2.25rem] font-bold tracking-[-0.04em] text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[0.8rem] font-bold uppercase tracking-wider text-indigo-400/60">
                    {stat.label}
                  </p>
                </div>
                {index < stats.length - 1 ? (
                  <div className="mt-2 h-10 w-px bg-white/5" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

