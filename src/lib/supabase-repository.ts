import { createSupabaseBrowserClient } from "./supabase-client";
import type { Checkup, DailyEntry, FamilyState, Profile, Repository, Task } from "./types";

// This adapter is intentionally thin. It maps app-friendly camelCase models to
// Supabase tables. The first connected build will add family selection and auth.
export function createSupabaseRepository(familyId: string, userId: string): Repository {
  const supabase = createSupabaseBrowserClient();

  return {
    async loadFamilyState(): Promise<FamilyState> {
      const [profileResult, entriesResult, checkupsResult, tasksResult] = await Promise.all([
        supabase.from("pregnancy_profiles").select("*").eq("family_id", familyId).maybeSingle(),
        supabase.from("daily_entries").select("*").eq("family_id", familyId).order("entry_date", { ascending: false }),
        supabase.from("checkups").select("*").eq("family_id", familyId).order("checkup_date", { ascending: false }),
        supabase.from("tasks").select("*").eq("family_id", familyId).order("due_date", { ascending: true })
      ]);

      if (profileResult.error) throw profileResult.error;
      if (entriesResult.error) throw entriesResult.error;
      if (checkupsResult.error) throw checkupsResult.error;
      if (tasksResult.error) throw tasksResult.error;

      const profileRow = profileResult.data;
      return {
        profile: {
          familyName: "我们的等待",
          babyName: profileRow?.baby_name ?? "",
          dueDate: profileRow?.due_date ?? "",
          dailyReminderTime: profileRow?.daily_reminder_time ?? "20:30",
          letter: profileRow?.letter ?? ""
        },
        entries: (entriesResult.data ?? []).map((row) => ({
          id: row.id,
          date: row.entry_date,
          body: row.body ?? [],
          mood: row.mood ?? [],
          breakfast: row.breakfast ?? "",
          lunch: row.lunch ?? "",
          dinner: row.dinner ?? "",
          cravings: row.cravings ?? "",
          motherNote: row.mother_note ?? "",
          fatherNote: row.father_note ?? "",
          visibility: row.visibility,
          createdBy: row.created_by,
          updatedAt: row.updated_at
        })),
        checkups: (checkupsResult.data ?? []).map((row) => ({
          id: row.id,
          date: row.checkup_date,
          hospital: row.hospital ?? "",
          item: row.item,
          nextDate: row.next_date ?? "",
          note: row.note ?? "",
          visibility: row.visibility,
          createdBy: row.created_by,
          updatedAt: row.updated_at
        })),
        tasks: (tasksResult.data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          dueDate: row.due_date ?? "",
          materials: row.materials ?? "",
          done: row.done,
          visibility: row.visibility,
          createdBy: row.created_by,
          updatedAt: row.updated_at
        }))
      };
    },
    async saveProfile(profile: Profile) {
      const { error } = await supabase.from("pregnancy_profiles").upsert({
        family_id: familyId,
        baby_name: profile.babyName,
        due_date: profile.dueDate || null,
        daily_reminder_time: profile.dailyReminderTime || "20:30",
        letter: profile.letter
      });
      if (error) throw error;
    },
    async upsertDailyEntry(entry: DailyEntry) {
      const { error } = await supabase.from("daily_entries").upsert({
        id: entry.id,
        family_id: familyId,
        entry_date: entry.date,
        body: entry.body,
        mood: entry.mood,
        breakfast: entry.breakfast,
        lunch: entry.lunch,
        dinner: entry.dinner,
        cravings: entry.cravings,
        mother_note: entry.motherNote,
        father_note: entry.fatherNote,
        visibility: entry.visibility,
        created_by: userId
      });
      if (error) throw error;
    },
    async deleteDailyEntry(id: string) {
      const { error } = await supabase.from("daily_entries").delete().eq("id", id);
      if (error) throw error;
    },
    async upsertCheckup(checkup: Checkup) {
      const { error } = await supabase.from("checkups").upsert({
        id: checkup.id,
        family_id: familyId,
        checkup_date: checkup.date,
        hospital: checkup.hospital,
        item: checkup.item,
        next_date: checkup.nextDate || null,
        note: checkup.note,
        visibility: checkup.visibility,
        created_by: userId
      });
      if (error) throw error;
    },
    async deleteCheckup(id: string) {
      const { error } = await supabase.from("checkups").delete().eq("id", id);
      if (error) throw error;
    },
    async upsertTask(task: Task) {
      const { error } = await supabase.from("tasks").upsert({
        id: task.id,
        family_id: familyId,
        title: task.title,
        due_date: task.dueDate || null,
        materials: task.materials,
        done: task.done,
        visibility: task.visibility,
        created_by: userId
      });
      if (error) throw error;
    },
    async deleteTask(id: string) {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    }
  };
}
