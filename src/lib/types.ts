export type Visibility = "shared" | "private" | "mother_private";

export type Profile = {
  familyName: string;
  babyName: string;
  dueDate: string;
  dailyReminderTime: string;
  letter: string;
};

export type DailyEntry = {
  id: string;
  date: string;
  body: string[];
  mood: string[];
  breakfast?: string;
  lunch?: string;
  dinner?: string;
  cravings?: string;
  motherNote?: string;
  fatherNote?: string;
  attachmentUrl?: string;
  visibility: Visibility;
  createdBy: string;
  updatedAt: string;
};

export type Checkup = {
  id: string;
  date: string;
  hospital?: string;
  item: string;
  nextDate?: string;
  note?: string;
  reportUrl?: string;
  visibility: Visibility;
  createdBy: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  title: string;
  dueDate?: string;
  materials?: string;
  done: boolean;
  visibility: Visibility;
  createdBy: string;
  updatedAt: string;
};

export type FamilyState = {
  profile: Profile;
  entries: DailyEntry[];
  checkups: Checkup[];
  tasks: Task[];
};

export type Repository = {
  loadFamilyState: () => Promise<FamilyState>;
  saveProfile: (profile: Profile) => Promise<void>;
  upsertDailyEntry: (entry: DailyEntry) => Promise<void>;
  deleteDailyEntry: (id: string) => Promise<void>;
  upsertCheckup: (checkup: Checkup) => Promise<void>;
  deleteCheckup: (id: string) => Promise<void>;
  upsertTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
};
