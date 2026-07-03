"use server";

import { redirect } from "next/navigation";
import { setSimpleSession, type SimpleRole } from "@/lib/simple-session";
import { findFamilyByInviteCode, upsertSimpleMember } from "@/lib/simple-server-repository";

export async function loginWithInvite(formData: FormData) {
  const inviteCode = String(formData.get("inviteCode") || "").trim().toUpperCase();
  const role = String(formData.get("role") || "") as SimpleRole;
  const displayName = String(formData.get("displayName") || "").trim();

  const family = await findFamilyByInviteCode(inviteCode);

  if (!family) {
    redirect("/login?error=invite");
  }

  if (role !== "mother" && role !== "father") {
    redirect("/login?error=role");
  }

  const finalDisplayName = displayName || (role === "mother" ? "妈妈" : "爸爸");
  await upsertSimpleMember(family.id, role, finalDisplayName);

  await setSimpleSession({
    familyId: family.id,
    role,
    displayName: finalDisplayName,
    loggedInAt: new Date().toISOString()
  });

  redirect("/");
}
