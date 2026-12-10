import { handle } from "@upstash/realtime";
import { auth } from "@/lib/auth/config";
import { WINNER_SHOW_CHANNEL, winnerShowRealtime } from "@/lib/realtime/winner-show";

export const GET = winnerShowRealtime
    ? handle({
          realtime: winnerShowRealtime,
          middleware: async ({ request, channels }) => {
              if (channels.length !== 1 || channels[0] !== WINNER_SHOW_CHANNEL) {
                  return new Response("Unknown realtime channel", { status: 403 });
              }

              const session = await auth.api.getSession({ headers: request.headers });
              const user = session?.user;
              const isStaff = user?.role === "organizer" || user?.role === "admin";
              const isBanned = Boolean(user?.banned && (!user.banExpires || user.banExpires > new Date()));
              if (!user || !isStaff || isBanned) return new Response("Unauthorized", { status: 401 });
          },
      })
    : async () => new Response("Realtime is not configured", { status: 503 });
