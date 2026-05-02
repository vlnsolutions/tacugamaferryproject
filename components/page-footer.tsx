import { appConfig } from "@/lib/env";

export function PageFooter() {
  return (
    <footer className="mt-8 border-t border-border pt-5 text-center text-xs font-medium text-muted-foreground">
      Powered by {appConfig.companyName} | Copyright &copy; {appConfig.companyName}. All Rights Reserved.
    </footer>
  );
}


