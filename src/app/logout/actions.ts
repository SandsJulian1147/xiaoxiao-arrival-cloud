"use server";

import { redirect } from "next/navigation";
import { clearSimpleSession } from "@/lib/simple-session";

export async function logout() {
  await clearSimpleSession();
  redirect("/login");
}
