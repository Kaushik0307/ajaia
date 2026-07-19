import { Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/features/auth/AuthContext";

interface AppHeaderProps {
  children?: React.ReactNode;
}

/** Top navigation bar shown across authenticated pages. */
export function AppHeader({ children }: AppHeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
            DocFlow
          </span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-2">
          {children}
          <ThemeToggle />
          {user && (
            <div className="ml-1 hidden items-center gap-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={logout} title="Log out">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
