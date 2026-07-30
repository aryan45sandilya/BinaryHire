import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import Sidebar from "./components/layout/Sidebar";
import Dashboard from "./pages/Dashboard";
import Candidates from "./pages/Candidates";
import JobRoles from "./pages/JobRoles";
import Settings from "./pages/Settings";
import CandidateProfile from "./pages/CandidateProfile";
import { Menu, Bell, Search, Sparkles, Terminal } from "lucide-react";

function AppContent() {
  const { user, loading, logout } = useAuth();
  
  // Navigation tabs state
  const [currentTab, setCurrentTab] = useState("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Candidate profile view state
  const [profileCandidateId, setProfileCandidateId] = useState<string | null>(null);
  
  // Auth state toggles for landing pages
  const [authView, setAuthView] = useState<"landing" | "login" | "register">("landing");

  // Reset profile view when switching away from candidates tab
  const handleTabChange = (tab: string) => {
    if (tab !== "candidates") setProfileCandidateId(null);
    setCurrentTab(tab);
  };

  // Notifications drawer simulation
  const [showNotifications, setShowNotifications] = useState(false);

  // Global modals control passed to Dashboard triggers
  const [triggerCandidateModal, setTriggerCandidateModal] = useState(false);
  const [triggerJobModal, setTriggerJobModal] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center font-mono text-xs">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-accent-teal border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-ink-muted">Synchronizing BinaryHire session...</p>
        </div>
      </div>
    );
  }

  // Not logged in routing flow — if user is already logged in, show dashboard
  if (!user) {
    if (authView === "login") {
      return (
        <div className="relative">
          <button 
            onClick={() => setAuthView("landing")} 
            className="absolute top-6 left-6 text-xs font-semibold font-mono text-ink-muted hover:text-accent-teal flex items-center gap-1 cursor-pointer z-50 bg-surface border border-rule px-3 py-1.5 rounded-md shadow-xs"
          >
            ← Back to Product Home
          </button>
          <AuthPage initialMode="login" />
        </div>
      );
    }
    if (authView === "register") {
      return (
        <div className="relative">
          <button 
            onClick={() => setAuthView("landing")} 
            className="absolute top-6 left-6 text-xs font-semibold font-mono text-ink-muted hover:text-accent-teal flex items-center gap-1 cursor-pointer z-50 bg-surface border border-rule px-3 py-1.5 rounded-md shadow-xs"
          >
            ← Back to Product Home
          </button>
          <AuthPage initialMode="register" />
        </div>
      );
    }
    return (
      <LandingPage 
        onLoginClick={() => {
          localStorage.removeItem("bh_token");
          localStorage.removeItem("bh_user");
          logout();
          setAuthView("login");
        }} 
        onRegisterClick={() => {
          localStorage.removeItem("bh_token");
          localStorage.removeItem("bh_user");
          logout();
          setAuthView("register");
        }} 
      />
    );
  }

  // Authenticated Dashboard Layout Flow
  const renderTabContent = () => {
    switch (currentTab) {
      case "dashboard":
        return (
          <Dashboard 
            onNavigate={setCurrentTab}
            onOpenCandidateModal={() => {
              setCurrentTab("candidates");
              // Wait briefly for candidates page to mount, then trigger
              setTimeout(() => {
                const btn = document.getElementById("btn-add-candidate");
                if (btn) btn.click();
              }, 100);
            }}
            onOpenJobModal={() => {
              setCurrentTab("jobs");
              setTimeout(() => {
                const btn = document.getElementById("btn-add-job");
                if (btn) btn.click();
              }, 100);
            }}
          />
        );
      case "candidates":
        return profileCandidateId ? (
          <CandidateProfile
            candidateId={profileCandidateId}
            onBack={() => setProfileCandidateId(null)}
            onEdit={() => {
              setProfileCandidateId(null);
              setCurrentTab("candidates");
            }}
          />
        ) : (
          <Candidates onViewProfile={(id) => setProfileCandidateId(id)} />
        );
      case "jobs":
        return <JobRoles />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard onNavigate={setCurrentTab} onOpenCandidateModal={() => {}} onOpenJobModal={() => {}} />;
    }
  };

  return (
    <div className="flex h-screen bg-canvas overflow-hidden relative">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={handleTabChange} 
        mobileOpen={mobileSidebarOpen} 
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Contents Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Header navbar */}
        <header className="h-16 bg-surface border-b border-rule shrink-0 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            {/* Mobile Menu Trigger */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              id="mobile-sidebar-toggle"
              className="lg:hidden p-1.5 text-ink-muted hover:text-ink transition-colors border border-rule rounded-none bg-canvas"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            {/* Global Context Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-ink-muted font-mono">
              <span className="font-bold text-ink">BinaryHire OS</span>
              <span className="text-rule">/</span>
              <span className="capitalize text-accent-teal">{currentTab}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 relative">
            {/* Notifications icon */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              id="notifications-indicator"
              className="p-2 border border-rule rounded-none hover:border-accent-teal text-ink-muted hover:text-ink transition-all relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-accent-teal rounded-full" />
            </button>

            {/* Notifications panel */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-72 bg-surface border border-rule shadow-2xl p-4 z-40 space-y-3" id="notifications-panel">
                <div className="flex items-center justify-between border-b border-rule pb-2">
                  <span className="text-xs font-bold text-ink font-mono uppercase">Recruiter Alerts</span>
                  <button onClick={() => setShowNotifications(false)} className="text-ink-muted hover:text-ink text-[10px] font-mono">
                    Dismiss
                  </button>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-2 border border-accent-teal/20 bg-accent-teal/5 rounded-none">
                    <span className="font-bold text-ink block font-mono text-[10px] uppercase mb-0.5">AI Evaluation Ready</span>
                    <span className="text-ink-muted font-sans text-[11px]">Screen report initialized for Clara Montgomery.</span>
                  </div>
                  <div className="p-2 border border-rule bg-canvas rounded-none">
                    <span className="font-bold text-ink block font-mono text-[10px] uppercase mb-0.5">Interview Scheduled</span>
                    <span className="text-ink-muted font-sans text-[11px]">Ray Chen is scheduled for Monday, July 20, 2026.</span>
                  </div>
                </div>
              </div>
            )}

            {/* Workspace Pill — role aware */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold font-mono ${
              user?.role === "Admin"
                ? "bg-accent-teal text-white"
                : user?.role === "HiringManager"
                ? "bg-surface border border-accent-mustard/40 text-accent-mustard"
                : "bg-surface border border-rule text-ink-muted"
            }`}>
              <Sparkles className="w-3.5 h-3.5 text-accent-mustard" />
              <span>
                {user?.role === "Admin" ? "Admin Portal" : user?.role === "HiringManager" ? "Hiring Manager" : "Recruiter Portal"}
              </span>
            </div>
          </div>
        </header>

        {/* Dynamic Page content */}
        <main className="flex-1">
          {renderTabContent()}
        </main>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
