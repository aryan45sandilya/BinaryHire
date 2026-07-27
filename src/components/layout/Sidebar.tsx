import React from "react";
import { useAuth } from "../../context/AuthContext";
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  Settings as SettingsIcon, 
  LogOut, 
  BookOpen,
  Menu,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({ currentTab, setCurrentTab, mobileOpen, setMobileOpen }: SidebarProps) {
  const { user, logout } = useAuth();

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "candidates", label: "Candidates Folder", icon: Users },
    { id: "jobs", label: "Job Ledgers", icon: Briefcase },
    { id: "settings", label: "Settings", icon: SettingsIcon },
  ];

  // Role-based access: only Admin can publish/delete job specs
  const isAdmin = user?.role === "Admin";

  // Role badge config
  const roleBadge = user?.role === "Admin"
    ? { label: "ADMIN ACCESS", color: "bg-accent-mustard/20 border-accent-mustard/30 text-accent-mustard" }
    : user?.role === "HiringManager"
    ? { label: "HIRING MANAGER", color: "bg-accent-teal/20 border-accent-teal/30 text-accent-teal" }
    : { label: "RECRUITER", color: "bg-rule/40 border-rule text-ink-muted" };

  const handleNav = (tabId: string) => {
    setCurrentTab(tabId);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-surface border-r border-rule">
      {/* Brand Header */}
      <div className="p-6 border-b border-rule flex items-center gap-3">
        <div className="w-8 h-8 rounded-sm bg-accent-teal flex items-center justify-center text-white">
          <BookOpen className="w-4 h-4" id="sidebar-logo-icon" />
        </div>
        <div>
          <span className="font-serif text-xl font-bold tracking-tight text-ink">
            Binary<span className="text-accent-teal">Hire</span>
          </span>
          <div className="text-[9px] font-mono tracking-wider text-ink-muted uppercase font-semibold">
            Recruiter's Ledger
          </div>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1" id="sidebar-navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-none text-sm font-medium transition-all relative ${
                isActive
                  ? "bg-accent-teal text-white"
                  : "text-ink-muted hover:bg-canvas hover:text-ink"
              }`}
            >
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent-mustard" />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              <span className="font-sans">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User Session Footer */}
      {user && (
        <div className="p-4 border-t border-rule bg-surface" id="sidebar-user-footer">
          <div className="flex items-center gap-3 mb-4">
            <img
              src={user.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120"}
              alt={user.name}
              className="w-10 h-10 rounded-none object-cover border border-rule"
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-ink truncate font-sans">
                {user.name}
              </div>
              <div className="text-[10px] font-mono text-ink-muted truncate">
                {user.role} • {user.department || "Talent"}
              </div>
              {roleBadge && (
                <span className={`inline-block mt-0.5 px-1.5 py-0.5 border font-mono text-[8px] font-bold uppercase tracking-wide ${roleBadge.color}`}>
                  {roleBadge.label}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={logout}
            id="btn-logout"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-rule hover:border-danger-brick hover:bg-danger-brick/10 hover:text-danger-brick rounded-none text-xs font-mono font-semibold text-ink-muted transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Close Session</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Persistent) */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer (AnimatePresence) */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            {/* Content Drawer */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed top-0 bottom-0 left-0 w-72 shadow-2xl z-50 flex flex-col"
            >
              {/* Close Button — inside drawer at top right */}
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-3 right-3 z-10 w-8 h-8 bg-canvas border border-rule rounded-none flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface transition-all"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
