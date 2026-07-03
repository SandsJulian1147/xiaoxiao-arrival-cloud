import { redirect } from "next/navigation";
import { HomeClient } from "@/components/HomeClient";
import { getSimpleSession } from "@/lib/simple-session";
import { logout } from "./logout/actions";

export default async function HomePage() {
  const session = await getSimpleSession();
  if (!session) redirect("/login");

  return <HomeClient session={session} logoutAction={logout} />;
}
