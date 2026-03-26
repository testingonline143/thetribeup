import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./use-auth";
import { useToast } from "./use-toast";

export function useRealtimeNotifications() {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const userId = user.id;

    channelRef.current = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes" as any,
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          const n = payload.new;

          queryClient.invalidateQueries({ queryKey: ["/api/notifications/unread-count"] });
          queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });

          toast({
            title: n.title,
            description: n.message,
            ...(n.link_url
              ? {
                  action: (
                    <button
                      onClick={() => window.location.assign(n.link_url)}
                      className="text-xs font-semibold underline"
                      style={{ color: "var(--terra)" }}
                    >
                      View
                    </button>
                  ) as any,
                }
              : {}),
          });
        }
      )
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [isAuthenticated, user?.id, queryClient, toast]);
}
