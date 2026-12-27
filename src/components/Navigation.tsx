import { getCurrentUserContext } from "@/lib/supabase/server";
import NavLinks from "./NavLinks";

export default async function Navigation() {
  const user = await getCurrentUserContext();
  return <NavLinks signedIn={!!user} admin={user?.systemRole === "super_admin"} />;
}
