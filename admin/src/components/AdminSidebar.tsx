import { useState } from 'react';
import { LogOut, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AdminBrandMark } from '@/components/AdminBrandMark';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { ADMIN_NAV_ITEMS } from '@/navigation';

type AdminSidebarProps = {
  adminName: string | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  showHeader?: boolean;
};

export function AdminSidebar({
  adminName,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  showHeader = true,
}: AdminSidebarProps) {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);

  const email = session?.user.email ?? '';
  const displayName = adminName?.trim() || 'Agency Administrator';

  async function handleSignOut() {
    setSigningOut(true);
    const error = await signOut();
    setSigningOut(false);
    if (!error) {
      navigate('/', { replace: true });
    }
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {showHeader ? (
          <div
            className={`flex items-center border-b border-[#E5DDD0] pb-4 pt-1 dark:border-white/10 ${
              collapsed ? 'justify-center px-1' : 'justify-between px-2'
            }`}
          >
            <AdminBrandMark compact={collapsed} />
            {onToggleCollapse && !collapsed ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse admin sidebar"
                title="Collapse sidebar"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#5B6469] transition-colors hover:bg-[#F3EDE3] hover:text-[#1E2528] focus-visible:outline-2 focus-visible:outline-[#B35C43] dark:text-[#A9B7C2] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}

        {onToggleCollapse && collapsed ? (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand admin sidebar"
              title="Expand sidebar"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E5DDD0] text-[#5B6469] transition-colors hover:bg-[#F3EDE3] hover:text-[#1E2528] focus-visible:outline-2 focus-visible:outline-[#B35C43] dark:border-white/10 dark:text-[#A9B7C2] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <nav
          aria-label="Agency admin portal navigation"
          className={showHeader ? 'mt-4' : ''}
        >
          {!collapsed ? (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A8287]">
              Operations
            </p>
          ) : null}
          <ul className="space-y-1">
            {ADMIN_NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  title={collapsed ? label : undefined}
                  aria-label={label}
                  className={({ isActive }) =>
                    `flex min-h-9.5 items-center rounded-lg text-[13.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] ${
                      collapsed
                        ? 'justify-center px-2 py-2'
                        : 'gap-3 px-3 py-2'
                    } ${
                      isActive
                        ? 'bg-[#1E2528] font-medium text-[#FAF7F2] dark:bg-[#E7DEC9] dark:text-[#10222E]'
                        : 'text-[#4B555A] hover:bg-[#F3EDE3] hover:text-[#1E2528] dark:text-[#B7C3C8] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? <span className="truncate">{label}</span> : null}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Signed-in admin summary + Theme + Logout */}
      <div className="mt-4 border-t border-[#E5DDD0] pt-3.5 dark:border-white/10">
        {!collapsed ? (
          <div className="rounded-lg border border-[#EDE6DA] bg-[#FAF7F2] px-3 py-2.5 dark:border-white/10 dark:bg-white/5">
            <p className="truncate text-xs font-semibold text-[#1E2528] dark:text-[#F4EFE6]">
              {displayName}
            </p>
            {email ? (
              <p className="mt-0.5 truncate text-[11px] text-[#697277] dark:text-[#A9B7C2]">
                {email}
              </p>
            ) : null}
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B35C43] dark:text-[#DC8A72]">
              agency_admin
            </p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`mt-2 flex w-full cursor-pointer items-center rounded-lg py-2 text-sm font-medium text-[#4B555A] transition-colors hover:bg-[#F3EDE3] hover:text-[#1E2528] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] dark:text-[#B7C3C8] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6] ${
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-3 text-left'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {!collapsed ? (
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          title={collapsed ? 'Sign out' : undefined}
          aria-label="Sign out of admin portal"
          className={`mt-1 flex w-full cursor-pointer items-center rounded-lg py-2.5 text-sm font-medium text-[#4B555A] transition-colors hover:bg-[#F3EDE3] hover:text-[#1E2528] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35C43] disabled:opacity-50 dark:text-[#B7C3C8] dark:hover:bg-white/10 dark:hover:text-[#F4EFE6] ${
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-3 text-left'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed ? (
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          ) : null}
        </button>
      </div>
    </div>
  );
}
