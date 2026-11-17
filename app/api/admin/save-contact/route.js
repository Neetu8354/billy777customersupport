import { getAdmin, adminCanAccess, getUserById, emitToAdmins, db, save } from "@/lib/db";
import { remote, remoteOn } from "@/lib/remote";

export const dynamic = "force-dynamic";

/* POST { userId, name } — agent renames a customer's display_name ("Save contact").
   Main admin can rename anyone; agents only their own routed users. */
export async function POST(req) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ success: false }, { status: 401 });
  let b = {};
  try { b = await req.json(); } catch {}
  const userId = Number(b.userId);
  const name = String(b.name || "").trim().slice(0, 80);
  if (!userId || !name) return Response.json({ success: false, error: "Name required" }, { status: 400 });

  const user = await getUserById(userId);
  if (!user || !adminCanAccess(admin, user)) {
    return Response.json({ success: false, error: "Not your user" }, { status: 403 });
  }

  if (remoteOn) await remote.patchUser(userId, { display_name: name });
  else {
    user.display_name = name; // same object db.users[userId] holds
    save();
  }

  emitToAdmins(user, "user", {}); // refresh admin lists so the new name shows
  return Response.json({ success: true, user: { id: userId, display_name: name } });
}
