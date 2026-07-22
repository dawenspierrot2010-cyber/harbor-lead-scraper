import { Link, Outlet, useLocation } from "react-router-dom";
import { Search, Users, Anchor, Columns3, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Lead Finder", path: "/", icon: Search },
  { label: "Pipeline", path: "/pipeline", icon: Columns3 },
  { label: "CRM", path: "/crm", icon: Users },
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-600/30 ring-1 ring-white/10">
              <Anchor className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-base">Harbor Digital</div>
              <div className="text-[11px] text-muted-foreground tracking-wide">Lead Finder</div>
            </div>
          </div>
          <nav className="flex items-center gap-1">
            {TABS.map((t) => {
              const active = location.pathname === t.path;
              const Icon = t.icon;
              return (
                <Link
                  key={t.path}
                  to={t.path}
                  className={cn(
                    "flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}