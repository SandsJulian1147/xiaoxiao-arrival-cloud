import type { Checkup, DailyEntry, FamilyState, Profile, Repository, Task } from "./types";

const storageKey = "xiaoxiao-arrival-cloud-local-v1";
const localUserId = "local-parent";

function now() {
  return new Date().toISOString();
}

export function makeId() {
  return crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function defaultState(): FamilyState {
  return {
    profile: {
      familyName: "我们的等待",
      babyName: "",
      dueDate: "",
      dailyReminderTime: "20:30",
      letter: ""
    },
    entries: [],
    checkups: [],
    tasks: [
      {
        id: makeId(),
        title: "建档",
        dueDate: "",
        materials: "身份证、医保卡、既往检查单",
        done: false,
        visibility: "shared",
        createdBy: localUserId,
        updatedAt: now()
      },
      {
        id: makeId(),
        title: "准备住院包",
        dueDate: "",
        materials: "妈妈用品、宝宝衣物、证件",
        done: false,
        visibility: "shared",
        createdBy: localUserId,
        updatedAt: now()
      }
    ]
  };
}

function read(): FamilyState {
  const fallback = defaultState();
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<FamilyState>;
    return {
      profile: { ...fallback.profile, ...parsed.profile },
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      checkups: Array.isArray(parsed.checkups) ? parsed.checkups : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks
    };
  } catch {
    return fallback;
  }
}

function write(state: FamilyState) {
  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

export function createLocalRepository(): Repository {
  return {
    async loadFamilyState() {
      return read();
    },
    async saveProfile(profile: Profile) {
      const state = read();
      write({ ...state, profile });
    },
    async upsertDailyEntry(entry: DailyEntry) {
      const state = read();
      write({
        ...state,
        entries: [...state.entries.filter((item) => item.id !== entry.id), { ...entry, updatedAt: now() }]
      });
    },
    async deleteDailyEntry(id: string) {
      const state = read();
      write({ ...state, entries: state.entries.filter((item) => item.id !== id) });
    },
    async upsertCheckup(checkup: Checkup) {
      const state = read();
      write({
        ...state,
        checkups: [...state.checkups.filter((item) => item.id !== checkup.id), { ...checkup, updatedAt: now() }]
      });
    },
    async deleteCheckup(id: string) {
      const state = read();
      write({ ...state, checkups: state.checkups.filter((item) => item.id !== id) });
    },
    async upsertTask(task: Task) {
      const state = read();
      write({
        ...state,
        tasks: [...state.tasks.filter((item) => item.id !== task.id), { ...task, updatedAt: now() }]
      });
    },
    async deleteTask(id: string) {
      const state = read();
      write({ ...state, tasks: state.tasks.filter((item) => item.id !== id) });
    }
  };
}
