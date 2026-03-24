import { useState } from "react";
import { useLocation } from "wouter";
import { Home, Users, Calendar, User, Plus, X, PenLine, LayoutGrid } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Drawer } from "vaul";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

const HIDDEN_PATHS = ["/login", "/onboarding", "/scan", "/matched-clubs", "/admin", "/reset-password"];

function getActiveTab(location: string): string {
  if (location === "/home" || location.startsWith("/home/")) return "/home";
  if (location.startsWith("/explore") || location.startsWith("/club/") || location.startsWith("/c/")) return "/explore";
  if (location.startsWith("/events") || location.startsWith("/event/")) return "/events";
  if (location.startsWith("/profile") || location.startsWith("/member/") || location.startsWith("/my-payments") || location.startsWith("/my-clubs")) return "/profile";
  if (location.startsWith("/organizer") || location.startsWith("/create")) return "/organizer";
  if (location.startsWith("/notifications")) return "/notifications";
  return location;
}

export function BottomNav() {
  const [location, navigate] = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();

  const isHidden =
    !isAuthenticated ||
    location === "/" ||
    HIDDEN_PATHS.some((p) => location === p || location.startsWith(p + "/"));

  const isOrganiser = user?.role === "organiser" || user?.role === "admin";
  const isCreator = isOrganiser;

  const { data: pendingData } = useQuery<{ count: number }>({
    queryKey: ["/api/organizer/pending-requests-count"],
    enabled: isAuthenticated && isOrganiser && !isHidden,
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 2,
  });
  const pendingCount = pendingData?.count ?? 0;

  if (isHidden) return null;

  const activeTab = getActiveTab(location);

  const leftTabs = [
    { path: "/explore", label: "Clubs", icon: Users },
    { path: "/events", label: "Events", icon: Calendar },
  ];

  const rightTabs = [
    { path: "/home", label: "Feed", icon: Home },
    { path: "/profile", label: "Profile", icon: User },
  ];

  const renderTab = (tab: { path: string; label: string; icon: React.ElementType; badge?: number; navigateTo?: string }, key: string) => {
    const isActive = activeTab === tab.path;
    const Icon = tab.icon;
    return (
      <button
        key={key}
        onClick={() => navigate(tab.navigateTo ?? tab.path)}
        className="flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-all active:scale-95"
        data-testid={`tab-${tab.label.toLowerCase()}`}
      >
        <div className="relative">
          <Icon
            style={{
              width: 24,
              height: 24,
              color: isActive ? "#FFFFFF" : "#4A4A4A",
              strokeWidth: isActive ? 2.2 : 1.8,
              transition: "color 0.15s ease",
            }}
          />
          {tab.badge !== undefined && tab.badge > 0 && (
            <span
              className="absolute rounded-full"
              style={{
                top: -3,
                right: -3,
                width: 8,
                height: 8,
                background: "#FFFFFF",
                border: "1.5px solid #000",
              }}
              data-testid="badge-manage-pending"
            />
          )}
        </div>
        <span
          style={{
            fontSize: "10px",
            fontWeight: isActive ? 600 : 400,
            letterSpacing: "0.2px",
            color: isActive ? "#FFFFFF" : "#4A4A4A",
            transition: "color 0.15s ease",
          }}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-50"
        style={{
          background: "#0A0A0A",
          borderTop: "1px solid #1E1E1E",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
        data-testid="nav-bottom"
      >
        <div className="flex items-center h-[60px] max-w-lg mx-auto px-1">
          {leftTabs.map((tab) => renderTab(tab, tab.path))}

          <div className="flex flex-col items-center justify-center flex-1">
            <button
              onClick={() => setDrawerOpen(true)}
              className="w-12 h-12 rounded-full flex items-center justify-center active:scale-95 transition-transform relative"
              style={{
                background: "#FFFFFF",
                boxShadow: "0 2px 12px rgba(255,255,255,0.15)",
              }}
              data-testid="button-fab"
            >
              <Plus className="w-5 h-5" style={{ color: "#000000", strokeWidth: 2.5 }} />
              {isOrganiser && pendingCount > 0 && (
                <span
                  className="absolute rounded-full flex items-center justify-center"
                  style={{
                    top: -2,
                    right: -2,
                    minWidth: 16,
                    height: 16,
                    padding: "0 3px",
                    background: "#000",
                    border: "1.5px solid #FFF",
                    fontSize: 9,
                    fontWeight: 700,
                    color: "#FFF",
                  }}
                  data-testid="badge-fab-pending"
                >
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
            </button>
          </div>

          {rightTabs.map((tab) => renderTab(tab, tab.path))}
        </div>
      </nav>

      <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Portal>
          <Drawer.Overlay
            className="fixed inset-0 z-50"
            style={{ background: "rgba(0,0,0,0.8)" }}
          />
          <Drawer.Content
            className="fixed bottom-0 left-0 right-0 z-50 outline-none"
            style={{ maxWidth: 480, margin: "0 auto" }}
            data-testid="drawer-fab-actions"
          >
            <div
              className="rounded-t-[20px] px-4 pt-3 pb-10"
              style={{ background: "#111111", borderTop: "1px solid #222222" }}
            >
              <div className="flex justify-center mb-5">
                <div className="w-9 h-[3px] rounded-full" style={{ background: "#333333" }} />
              </div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg text-white tracking-tight">Create</h3>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "#222222" }}
                  data-testid="button-close-drawer"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
              <div className="space-y-2">
                {isOrganiser && (
                  <Link
                    href="/organizer"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-4 p-4 rounded-[14px] active:scale-[0.98] transition-transform"
                    style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                    data-testid="action-manage-clubs"
                  >
                    <div
                      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 relative"
                      style={{ background: "#2A2A2A" }}
                    >
                      <LayoutGrid className="w-5 h-5 text-white" />
                      {pendingCount > 0 && (
                        <span
                          className="absolute rounded-full flex items-center justify-center"
                          style={{
                            top: -4,
                            right: -4,
                            minWidth: 16,
                            height: 16,
                            padding: "0 3px",
                            background: "#FFFFFF",
                            fontSize: 9,
                            fontWeight: 700,
                            color: "#000",
                          }}
                        >
                          {pendingCount > 9 ? "9+" : pendingCount}
                        </span>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-[15px] text-white">Manage Clubs</p>
                      <p className="text-[12px]" style={{ color: "#666666" }}>
                        {pendingCount > 0 ? `${pendingCount} pending request${pendingCount > 1 ? "s" : ""}` : "Events, members & revenue"}
                      </p>
                    </div>
                  </Link>
                )}

                <Link
                  href="/create?tab=club"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-4 p-4 rounded-[14px] active:scale-[0.98] transition-transform"
                  style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                  data-testid="action-create-club"
                >
                  <div
                    className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                    style={{ background: "#2A2A2A" }}
                  >
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-[15px] text-white">
                      {isOrganiser ? "Create Club" : "Propose a Club"}
                    </p>
                    <p className="text-[12px]" style={{ color: "#666666" }}>
                      {isOrganiser ? "Start your own community" : "Submit a club idea for your city"}
                    </p>
                  </div>
                </Link>

                {isOrganiser && (
                  <Link
                    href="/create?tab=event"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-4 p-4 rounded-[14px] active:scale-[0.98] transition-transform"
                    style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                    data-testid="action-create-event"
                  >
                    <div
                      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{ background: "#2A2A2A" }}
                    >
                      <Calendar className="w-5 h-5" style={{ color: "#F59E0B" }} />
                    </div>
                    <div>
                      <p className="font-semibold text-[15px] text-white">Create Event</p>
                      <p className="text-[12px]" style={{ color: "#666666" }}>Schedule a meetup or activity</p>
                    </div>
                  </Link>
                )}

                {isOrganiser && (
                  <Link
                    href="/organizer?tab=content"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-4 p-4 rounded-[14px] active:scale-[0.98] transition-transform"
                    style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                    data-testid="action-create-post"
                  >
                    <div
                      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                      style={{ background: "#2A2A2A" }}
                    >
                      <PenLine className="w-5 h-5" style={{ color: "#10B981" }} />
                    </div>
                    <div>
                      <p className="font-semibold text-[15px] text-white">Create Post</p>
                      <p className="text-[12px]" style={{ color: "#666666" }}>Share a moment with your club</p>
                    </div>
                  </Link>
                )}
              </div>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}
