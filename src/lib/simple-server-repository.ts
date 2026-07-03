import { createSupabaseAdminClient } from "./supabase-admin";
import type { Checkup, DailyEntry, FamilyState, Profile, Repository, Task } from "./types";
import type { SimpleRole } from "./simple-session";

type SimpleFamily = {
  id: string;
  name: string;
  invite_code: string;
  baby_name: string | null;
  due_date: string | null;
  daily_reminder_time: string | null;
  letter: string | null;
};

function now() {
  return new Date().toISOString();
}

function defaultProfile(family?: Partial<SimpleFamily>): Profile {
  return {
    familyName: family?.name || "我们的等待",
    babyName: family?.baby_name || "",
    dueDate: family?.due_date || "",
    dailyReminderTime: family?.daily_reminder_time || "20:30",
    letter: family?.letter || ""
  };
}

export async function findFamilyByInviteCode(inviteCode: string) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("simple_families")
    .select("*")
    .eq("invite_code", inviteCode)
    .maybeSingle<SimpleFamily>();

  if (error) throw error;
  return data;
}

export async function upsertSimpleMember(familyId: string, role: SimpleRole, displayName: string) {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("simple_members").upsert({
    family_id: familyId,
    role,
    display_name: displayName,
    last_seen_at: now()
  }, {
    onConflict: "family_id,role"
  });

  if (error) throw error;
}

export function createSimpleServerRepository(familyId: string, role: SimpleRole): Repository {
  const supabase = createSupabaseAdminClient();

  return {
    async loadFamilyState(): Promise<FamilyState> {
      const [familyResult, entriesResult, checkupsResult, tasksResult] = await Promise.all([
        supabase.from("simple_families").select("*").eq("id", familyId).maybeSingle<SimpleFamily>(),
        supabase.from("simple_daily_entries").select("*").eq("family_id", familyId).order("entry_date", { ascending: false }),
        supabase.from("simple_checkups").select("*").eq("family_id", familyId).order("checkup_date", { ascending: false }),
        supabase.from("simple_tasks").select("*").eq("family_id", familyId).order("due_date", { ascending: true })
      ]);

      if (familyResult.error) throw familyResult.error;
      if (entriesResult.error) throw entriesResult.error;
      if (checkupsResult.error) throw checkupsResult.error;
      if (tasksResult.error) throw tasksResult.error;

      return {
        profile: defaultProfile(familyResult.data || undefined),
        entries: (entriesResult.data || [])
          .filter((row) => row.visibility === "shared" || row.owner_role === role)
          .map((row) => ({
            id: row.id,
            date: row.entry_date,
            body: row.body || [],
            mood: row.mood || [],
            breakfast: row.breakfast || "",
            lunch: row.lunch || "",
            dinner: row.dinner || "",
            cravings: row.cravings || "",
            motherNote: row.mother_note || "",
            fatherNote: row.father_note || "",
            attachmentUrl: row.attachment_url || "",
            visibility: row.visibility,
            createdBy: row.owner_role || "shared",
            updatedAt: row.updated_at
          })),
        checkups: (checkupsResult.data || []).map((row) => ({
          id: row.id,
          date: row.checkup_date,
          hospital: row.hospital || "",
          item: row.item,
          nextDate: row.next_date || "",
          note: row.note || "",
          reportUrl: row.report_url || "",
          visibility: "shared",
          createdBy: row.updated_by,
          updatedAt: row.updated_at
        })),
        tasks: (tasksResult.data || []).map((row) => ({
          id: row.id,
          title: row.title,
          dueDate: row.due_date || "",
          materials: row.materials || "",
          done: row.done,
          visibility: "shared",
          createdBy: row.updated_by,
          updatedAt: row.updated_at
        }))
      };
    },
    async saveProfile(profile: Profile) {
      const { error } = await supabase.from("simple_families").update({
        name: profile.familyName,
        baby_name: profile.babyName,
        due_date: profile.dueDate || null,
        daily_reminder_time: profile.dailyReminderTime || "20:30",
        letter: profile.letter
      }).eq("id", familyId);

      if (error) throw error;
    },
    async upsertDailyEntry(entry: DailyEntry) {
      const ownerRole = entry.visibility === "shared" ? null : role;
      const { error } = await supabase.from("simple_daily_entries").upsert({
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
        attachment_url: entry.attachmentUrl,
        visibility: entry.visibility === "shared" ? "shared" : "private",
        owner_role: ownerRole,
        updated_by: role
      });

      if (error) throw error;
    },
    async deleteDailyEntry(id: string) {
      const { error } = await supabase.from("simple_daily_entries").delete().eq("id", id).eq("family_id", familyId);
      if (error) throw error;
    },
    async upsertCheckup(checkup: Checkup) {
      const { error } = await supabase.from("simple_checkups").upsert({
        id: checkup.id,
        family_id: familyId,
        checkup_date: checkup.date,
        hospital: checkup.hospital,
        item: checkup.item,
        next_date: checkup.nextDate || null,
        note: checkup.note,
        report_url: checkup.reportUrl,
        updated_by: role
      });

      if (error) throw error;
    },
    async deleteCheckup(id: string) {
      const { error } = await supabase.from("simple_checkups").delete().eq("id", id).eq("family_id", familyId);
      if (error) throw error;
    },
    async upsertTask(task: Task) {
      const { error } = await supabase.from("simple_tasks").upsert({
        id: task.id,
        family_id: familyId,
        title: task.title,
        due_date: task.dueDate || null,
        materials: task.materials,
        done: task.done,
        updated_by: role
      });

      if (error) throw error;
    },
    async deleteTask(id: string) {
      const { error } = await supabase.from("simple_tasks").delete().eq("id", id).eq("family_id", familyId);
      if (error) throw error;
    }
  };
}
