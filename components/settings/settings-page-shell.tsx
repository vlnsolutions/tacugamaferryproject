import type { ReactNode } from "react";
import { Cog, Layers3 } from "lucide-react";
import { EmptySurface, InfoChip, PageIntro, SurfacePanel, SurfaceHeader } from "@/components/page-system";

export function SettingsPageShell({
  eyebrow,
  title,
  description,
  sectionLabel,
  sectionDescription,
  children,
}: {
  eyebrow: ReactNode;
  title: string;
  description: string;
  sectionLabel: string;
  sectionDescription: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageIntro
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <>
            <InfoChip>Settings module</InfoChip>
            <InfoChip>Ready for UI handoff</InfoChip>
          </>
        }
      />

      <SurfacePanel>
        <SurfaceHeader
          title={sectionLabel}
          description={sectionDescription}
          meta={<InfoChip>Scaffolded page</InfoChip>}
        />

        <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-xl border border-border bg-card p-5">
            {children ?? (
              <EmptySurface
                icon={<Layers3 className="h-5 w-5" />}
                title="Page structure is ready"
                description="Send the next UI for this settings screen and I will implement it into this route."
              />
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Cog className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[0.92rem] font-semibold text-foreground">Implementation status</p>
                <p className="mt-1 text-[0.82rem] text-muted-foreground">Navigation and route are active.</p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm text-muted-foreground">
              <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
                This page is linked from the Settings dropdown in the sidebar.
              </div>
              <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
                The next UI you send can be dropped into this route without changing navigation again.
              </div>
            </div>
          </div>
        </div>
      </SurfacePanel>
    </div>
  );
}

