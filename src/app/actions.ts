"use server";

import { getSimpleSession } from "@/lib/simple-session";
import { createSimpleServerRepository } from "@/lib/simple-server-repository";
import type { Checkup, DailyEntry, Profile, Task } from "@/lib/types";

function requireSession() {
  return getSimpleSession().then((session) => {
    if (!session) throw new Error("Not logged in.");
    return session;
  });
}

export async function loadFamilyStateAction() {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  return repository.loadFamilyState();
}

export async function upsertDailyEntryAction(entry: DailyEntry) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.upsertDailyEntry(entry);
  return repository.loadFamilyState();
}

export async function saveProfileAction(profile: Profile) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.saveProfile(profile);
  return repository.loadFamilyState();
}

export async function upsertCheckupAction(checkup: Checkup) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.upsertCheckup(checkup);
  return repository.loadFamilyState();
}

export async function deleteCheckupAction(id: string) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.deleteCheckup(id);
  return repository.loadFamilyState();
}

export async function upsertTaskAction(task: Task) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.upsertTask(task);
  return repository.loadFamilyState();
}

export async function deleteTaskAction(id: string) {
  const session = await requireSession();
  const repository = createSimpleServerRepository(session.familyId, session.role);
  await repository.deleteTask(id);
  return repository.loadFamilyState();
}
