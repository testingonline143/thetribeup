import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useLocation } from "wouter";

export default function NotificationBell() {
  const [, navigate] = useLocation();

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ["/api/notifications/unread-count"],
    refetchInterval: 120_000,
  });

  const unreadCount = unreadData?.count ?? 0;

  return (
    <button
      onClick={() => navigate("/notifications")}
      className="relative w-10 h-10 flex items-center justify-center rounded-full card-native"
      data-testid="button-notifications-bell"
    >
      <Bell className="w-5 h-5" style={{ color: "#FAFAFA" }} />
      {unreadCount > 0 && (
        <span
          className="absolute -top-1 -right-1 min-w-[16px] h-4 flex items-center justify-center rounded-full text-black font-bold px-1"
          style={{ fontSize: "11px", background: "var(--terra)" }}
          data-testid="badge-notification-count"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}
