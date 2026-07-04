"use client";

import { useEffect, useRef, useState } from "react";
import { makeId } from "@/lib/local-repository";
import {
  deleteCheckupAction,
  deleteTaskAction,
  loadFamilyStateAction,
  saveProfileAction,
  upsertCheckupAction,
  upsertDailyEntryAction,
  upsertTaskAction
} from "@/app/actions";
import type { Checkup, DailyEntry, FamilyState, Profile, Task } from "@/lib/types";
import type { SimpleSession } from "@/lib/simple-session";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function dateLabel(date: string) {
  if (!date) return "未设置";
  return new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(new Date(`${date}T00:00:00`));
}

function splitTags(value: string) {
  return value.split(/[，,、]/).map((item) => item.trim()).filter(Boolean);
}

function roleLabel(role: SimpleSession["role"]) {
  return role === "mother" ? "妈妈" : "爸爸";
}

function actorLabel(actor: string) {
  if (actor === "mother") return "妈妈";
  if (actor === "father") return "爸爸";
  return "家人";
}

function updateLabel(value: string) {
  if (!value) return "刚刚";
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.max(0, Math.round(diff / 60000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function daysBetween(from: string, to: string) {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

function pregnancyInfo(dueDate: string) {
  if (!dueDate) return null;
  const start = new Date(`${dueDate}T00:00:00`);
  start.setDate(start.getDate() - 280);
  const days = Math.max(0, daysBetween(start.toISOString().slice(0, 10), todayISO()));
  return {
    week: Math.floor(days / 7) + 1,
    day: days % 7,
    left: Math.max(0, daysBetween(todayISO(), dueDate))
  };
}

function topItems(items: string[]) {
  const counts = items.reduce<Record<string, number>>((all, item) => {
    all[item] = (all[item] || 0) + 1;
    return all;
  }, {});
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name)
    .join("、");
}

function withinLastDays(date: string, days: number) {
  return daysBetween(date, todayISO()) >= 0 && daysBetween(date, todayISO()) < days;
}

function reminderText(date: string) {
  const diff = daysBetween(todayISO(), date);
  if (diff === 0) return "今天";
  if (diff === 1) return "明天";
  if (diff > 1) return `${diff} 天后`;
  if (diff === -1) return "昨天";
  return `${Math.abs(diff)} 天前`;
}

export function HomeClient({ session, logoutAction }: { session: SimpleSession; logoutAction: () => Promise<void> }) {
  const [state, setState] = useState<FamilyState | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [editingCheckupId, setEditingCheckupId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedEntry = state?.entries.find((entry) => entry.date === selectedDate);
  const editingCheckup = state?.checkups.find((checkup) => checkup.id === editingCheckupId);
  const editingTask = state?.tasks.find((task) => task.id === editingTaskId);

  useEffect(() => {
    loadFamilyStateAction().then(setState);
  }, []);

  function showNotice(tone: "success" | "error", text: string) {
    setNotice({ tone, text });
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), tone === "success" ? 2600 : 5200);
  }

  async function runAction(actionKey: string, successText: string, action: () => Promise<FamilyState>) {
    setBusyAction(actionKey);
    setNotice({ tone: "success", text: "正在保存..." });
    try {
      const nextState = await action();
      setState(nextState);
      showNotice("success", successText);
    } catch (error) {
      console.error(error);
      showNotice("error", "没有保存成功，请检查网络后再试一次。");
    } finally {
      setBusyAction(null);
    }
  }

  async function saveDemoEntry(formData: FormData) {
    if (!state) return;
    const nextEntry: DailyEntry = {
      id: selectedEntry?.id ?? makeId(),
      date: selectedDate,
      body: splitTags(String(formData.get("body") ?? "")),
      mood: splitTags(String(formData.get("mood") ?? "")),
      breakfast: String(formData.get("breakfast") ?? ""),
      lunch: String(formData.get("lunch") ?? ""),
      dinner: String(formData.get("dinner") ?? ""),
      cravings: String(formData.get("cravings") ?? ""),
      motherNote: String(formData.get("motherNote") ?? ""),
      fatherNote: String(formData.get("fatherNote") ?? ""),
      attachmentUrl: String(formData.get("attachmentUrl") ?? ""),
      visibility: formData.get("visibility") === "private" ? "private" : "shared",
      createdBy: session.role,
      updatedAt: new Date().toISOString()
    };
    await runAction("daily", `${dateLabel(selectedDate)} 已保存`, () => upsertDailyEntryAction(nextEntry));
  }

  async function saveCheckup(formData: FormData) {
    const editingId = String(formData.get("id") || "");
    const checkup: Checkup = {
      id: editingId || makeId(),
      date: String(formData.get("date") || todayISO()),
      hospital: String(formData.get("hospital") || ""),
      item: String(formData.get("item") || ""),
      nextDate: String(formData.get("nextDate") || ""),
      note: String(formData.get("note") || ""),
      reportUrl: String(formData.get("reportUrl") || ""),
      visibility: "shared",
      createdBy: session.role,
      updatedAt: new Date().toISOString()
    };
    await runAction("checkup", editingId ? "产检记录已更新" : "产检记录已保存", () => upsertCheckupAction(checkup));
    setEditingCheckupId(null);
  }

  async function removeCheckup(id: string) {
    await runAction(`delete-checkup-${id}`, "产检记录已删除", () => deleteCheckupAction(id));
    if (editingCheckupId === id) setEditingCheckupId(null);
  }

  async function saveTask(formData: FormData) {
    const editingId = String(formData.get("id") || "");
    const existingTask = state?.tasks.find((task) => task.id === editingId);
    const task: Task = {
      id: editingId || makeId(),
      title: String(formData.get("title") || ""),
      dueDate: String(formData.get("dueDate") || ""),
      materials: String(formData.get("materials") || ""),
      done: existingTask?.done ?? false,
      visibility: "shared",
      createdBy: session.role,
      updatedAt: new Date().toISOString()
    };
    await runAction("task", editingId ? "准备事项已更新" : "准备事项已记下", () => upsertTaskAction(task));
    setEditingTaskId(null);
  }

  async function toggleTask(task: Task) {
    await runAction(`toggle-task-${task.id}`, task.done ? "已恢复为待办" : "已标记完成", () =>
      upsertTaskAction({ ...task, done: !task.done, updatedAt: new Date().toISOString() })
    );
  }

  async function removeTask(id: string) {
    await runAction(`delete-task-${id}`, "准备事项已删除", () => deleteTaskAction(id));
    if (editingTaskId === id) setEditingTaskId(null);
  }

  async function saveProfile(formData: FormData) {
    const profile: Profile = {
      familyName: String(formData.get("familyName") || "我们的等待"),
      babyName: String(formData.get("babyName") || ""),
      dueDate: String(formData.get("dueDate") || ""),
      dailyReminderTime: String(formData.get("dailyReminderTime") || "20:30"),
      letter: String(formData.get("letter") || "")
    };
    await runAction("profile", "家庭设置已保存", () => saveProfileAction(profile));
  }

  async function shareInvite() {
    const url = typeof window !== "undefined" ? window.location.origin : "";
    const text = `邀请你加入「${state?.profile.familyName || "小小来临"}」：${url}，邀请码 XIAO2026`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "小小来临", text, url });
        showNotice("success", "邀请已经打开，可以发给家人了。");
        return;
      }
      await navigator.clipboard.writeText(text);
      showNotice("success", "邀请内容已复制，可以粘贴到微信。");
    } catch {
      showNotice("error", "没有复制成功，请手动复制页面链接。");
    }
  }

  if (!state) {
    return <main className="loading">正在打开你们的家庭空间...</main>;
  }

  const recentDates = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - index));
    return date.toISOString().slice(0, 10);
  });
  const info = pregnancyInfo(state.profile.dueDate);
  const weeklyEntries = state.entries
    .filter((entry) => withinLastDays(entry.date, 7))
    .sort((a, b) => b.date.localeCompare(a.date));
  const weeklyCheckups = state.checkups.filter((checkup) => withinLastDays(checkup.date, 7));
  const nextPlans = [
    ...state.checkups.filter((checkup) => checkup.nextDate).map((checkup) => ({
      date: checkup.nextDate || "",
      title: `下次产检：${checkup.item}`
    })),
    ...state.tasks.filter((task) => !task.done && task.dueDate).map((task) => ({
      date: task.dueDate || "",
      title: `准备事项：${task.title}`
    }))
  ].filter((item) => item.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const todayEntry = state.entries.find((entry) => entry.date === todayISO());
  const reminders = [
    {
      id: "daily-entry",
      type: "每日记录",
      title: todayEntry ? "今天已经记录过了" : "今晚记一下今天的身体和心情",
      date: todayISO(),
      tone: todayEntry ? "done" : "active"
    },
    ...state.checkups.filter((checkup) => checkup.nextDate).map((checkup) => ({
      id: `checkup-${checkup.id}`,
      type: "产检",
      title: `下次产检：${checkup.item}`,
      date: checkup.nextDate || "",
      tone: "active"
    })),
    ...state.tasks.filter((task) => !task.done && task.dueDate).map((task) => ({
      id: `task-${task.id}`,
      type: "准备",
      title: task.title,
      date: task.dueDate || "",
      tone: "active"
    }))
  ]
    .filter((item) => item.date >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const weeklyMood = topItems(weeklyEntries.flatMap((entry) => entry.mood));
  const weeklyBody = topItems(weeklyEntries.flatMap((entry) => entry.body));
  const latestNote = weeklyEntries.find((entry) => entry.motherNote || entry.fatherNote);
  const latestUpdates = [
    ...state.entries.map((entry) => ({ id: `entry-${entry.id}`, type: "每日记录", title: dateLabel(entry.date), actor: entry.createdBy, updatedAt: entry.updatedAt })),
    ...state.checkups.map((checkup) => ({ id: `checkup-${checkup.id}`, type: "产检", title: checkup.item, actor: checkup.createdBy, updatedAt: checkup.updatedAt })),
    ...state.tasks.map((task) => ({ id: `task-${task.id}`, type: "准备", title: task.title, actor: task.createdBy, updatedAt: task.updatedAt }))
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);

  return (
    <main className="app">
      {notice ? (
        <div className={`saveToast ${notice.tone}`} role="status" aria-live="polite">
          <span>{notice.tone === "success" ? "已同步" : "需要重试"}</span>
          <strong>{notice.text}</strong>
        </div>
      ) : null}
      <aside className="sidebar">
        <div className="brand">
          <div className="brandMark">小</div>
          <div>
            <strong>小小来临</strong>
            <span>云端协作版雏形</span>
          </div>
        </div>

        <section className="familyCard">
          <span>家庭空间</span>
          <strong>{state.profile.familyName}</strong>
          <p>{info ? `孕 ${info.week} 周 + ${info.day} 天` : "还没有设置预产期"}</p>
          <p>{roleLabel(session.role)} · {session.displayName}</p>
          <button className="softButton fullButton" type="button" onClick={shareInvite}>邀请家人加入</button>
          <form action={logoutAction}>
            <button className="softButton" type="submit">切换身份</button>
          </form>
        </section>
      </aside>

      <section className="content">
        <header className="hero">
          <p className="eyebrow">今天的小页</p>
          <h1>{info ? `孕 ${info.week} 周 + ${info.day} 天，距离预产期约 ${info.left} 天` : "先把家庭空间设置好"}</h1>
          <p>{state.profile.babyName ? `今天也在等 ${state.profile.babyName} 慢慢靠近。` : "设置宝宝昵称和预产期后，这里会显示你们的孕期进度。"}</p>
        </header>

        <section className="grid">
          <article className="card">
            <span>宝宝昵称</span>
            <strong>{state.profile.babyName || "未设置"}</strong>
          </article>
          <article className="card">
            <span>每日提醒</span>
            <strong>{state.profile.dailyReminderTime || "20:30"}</strong>
          </article>
          <article className="card">
            <span>当前身份</span>
            <strong>{roleLabel(session.role)}</strong>
          </article>
          <article className="card">
            <span>最近更新</span>
            <strong>{latestUpdates[0] ? `${actorLabel(latestUpdates[0].actor)} · ${updateLabel(latestUpdates[0].updatedAt)}` : "暂无记录"}</strong>
          </article>
        </section>

        <section className="activitySection">
          <div className="sectionTitle">
            <div>
              <p className="eyebrow">协作动态</p>
              <h2>最近谁更新了什么</h2>
            </div>
            <button className="softButton" type="button" onClick={shareInvite}>分享邀请</button>
          </div>
          <div className="activityList">
            {latestUpdates.length ? latestUpdates.map((item) => (
              <article className="activityItem" key={item.id}>
                <span>{item.type}</span>
                <strong>{item.title}</strong>
                <p>{actorLabel(item.actor)}更新 · {updateLabel(item.updatedAt)}</p>
              </article>
            )) : <p className="emptyText">还没有协作动态。</p>}
          </div>
        </section>

        <section className="reminderSection">
          <div className="sectionTitle">
            <div>
              <p className="eyebrow">提醒</p>
              <h2>最近要留意的事</h2>
            </div>
          </div>
          <div className="reminderList">
            {reminders.map((item) => (
              <article className={`reminderItem ${item.tone === "done" ? "done" : ""}`} key={item.id}>
                <span>{item.type}</span>
                <strong>{item.title}</strong>
                <p>{dateLabel(item.date)} · {reminderText(item.date)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="workspace">
          <div className="card">
            <div className="sectionTitle">
              <div>
                <p className="eyebrow">最近两周</p>
                <h2>点一天补记</h2>
              </div>
              <span className="pill">{selectedDate === todayISO() ? "今天" : dateLabel(selectedDate)}</span>
            </div>
            <div className="dateGrid">
              {recentDates.map((date) => {
                const entry = state.entries.find((item) => item.date === date);
                return (
                  <button
                    className={`dayCell ${entry ? "filled" : ""} ${date === selectedDate ? "selected" : ""}`}
                    key={date}
                    onClick={() => setSelectedDate(date)}
                    type="button"
                  >
                    <strong>{date === todayISO() ? "今天" : dateLabel(date)}</strong>
                    <span>{entry ? [...entry.mood, ...entry.body].slice(0, 2).join(" · ") || "已记录" : "未记录"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form action={saveDemoEntry} className="card formCard" key={selectedDate}>
            <p className="eyebrow">这一天</p>
            <h2>{dateLabel(selectedDate)}，{selectedEntry ? "修改记录" : "补记记录"}</h2>
            <label>身体感受<input name="body" defaultValue={selectedEntry?.body.join("，")} /></label>
            <label>心情<input name="mood" defaultValue={selectedEntry?.mood.join("，")} /></label>
            <div className="twoCol">
              <label>早餐<input name="breakfast" defaultValue={selectedEntry?.breakfast} /></label>
              <label>午餐<input name="lunch" defaultValue={selectedEntry?.lunch} /></label>
              <label>晚餐<input name="dinner" defaultValue={selectedEntry?.dinner} /></label>
              <label>想吃 / 忌口<input name="cravings" defaultValue={selectedEntry?.cravings} /></label>
            </div>
            <label>妈妈想写<textarea name="motherNote" rows={4} defaultValue={selectedEntry?.motherNote} /></label>
            <label>爸爸想写<textarea name="fatherNote" rows={3} defaultValue={selectedEntry?.fatherNote} /></label>
            <label>照片 / 附件链接<input name="attachmentUrl" defaultValue={selectedEntry?.attachmentUrl} placeholder="先粘贴图片或文件链接，后续再接上传" /></label>
            {selectedEntry?.attachmentUrl ? <a className="textLink" href={selectedEntry.attachmentUrl} target="_blank" rel="noreferrer">查看这天附件</a> : null}
            <label className="checkboxLabel">
              <input name="visibility" type="checkbox" value="private" defaultChecked={selectedEntry?.visibility === "private"} />
              这一天仅我可见
            </label>
            <button className="primaryButton" type="submit" disabled={busyAction === "daily"}>
              {busyAction === "daily" ? "保存中..." : "保存这一天"}
            </button>
          </form>
        </section>

        <section className="detailGrid">
          <article className="card panelCard">
            <div className="sectionTitle">
              <div>
                <p className="eyebrow">产检</p>
                <h2>医院小档案</h2>
              </div>
            </div>
            <form action={saveCheckup} className="compactForm" key={editingCheckupId || "new-checkup"}>
              <input name="id" type="hidden" value={editingCheckup?.id || ""} />
              <div className="twoCol">
                <label>检查日期<input name="date" type="date" required defaultValue={editingCheckup?.date || ""} /></label>
                <label>下次检查<input name="nextDate" type="date" defaultValue={editingCheckup?.nextDate || ""} /></label>
              </div>
              <label>项目<input name="item" placeholder="例如：NT、B超、糖耐" required defaultValue={editingCheckup?.item || ""} /></label>
              <label>医院 / 科室<input name="hospital" placeholder="例如：妇产科" defaultValue={editingCheckup?.hospital || ""} /></label>
              <label>报告链接<input name="reportUrl" placeholder="先粘贴报告图片或文件链接" defaultValue={editingCheckup?.reportUrl || ""} /></label>
              <label>医生嘱咐<textarea name="note" rows={3} defaultValue={editingCheckup?.note || ""} /></label>
              {editingCheckup ? <button className="softButton" type="button" onClick={() => setEditingCheckupId(null)}>取消修改</button> : null}
              <button className="primaryButton" type="submit" disabled={busyAction === "checkup"}>
                {busyAction === "checkup" ? "保存中..." : editingCheckup ? "保存修改" : "保存产检"}
              </button>
            </form>
            <div className="recordList">
              {state.checkups.length ? state.checkups.map((checkup) => (
                <div className="recordItem" key={checkup.id}>
                  <strong>{checkup.item}</strong>
                  <span>{dateLabel(checkup.date)} · {checkup.hospital || "未填写医院"}</span>
                  <p>{checkup.note || "暂无医生嘱咐"}</p>
                  <p className="metaText">{actorLabel(checkup.createdBy)}更新 · {updateLabel(checkup.updatedAt)}</p>
                  {checkup.reportUrl ? <a className="textLink" href={checkup.reportUrl} target="_blank" rel="noreferrer">查看报告</a> : null}
                  <div className="recordActions">
                    <button className="textButton" type="button" onClick={() => setEditingCheckupId(checkup.id)}>修改</button>
                    <button
                      className="textButton"
                      type="button"
                      disabled={busyAction === `delete-checkup-${checkup.id}`}
                      onClick={() => removeCheckup(checkup.id)}
                    >
                      {busyAction === `delete-checkup-${checkup.id}` ? "删除中..." : "删除"}
                    </button>
                  </div>
                </div>
              )) : <p className="emptyText">还没有产检记录。</p>}
            </div>
          </article>

          <article className="card panelCard">
            <div className="sectionTitle">
              <div>
                <p className="eyebrow">准备</p>
                <h2>把琐碎的事一件件办完</h2>
              </div>
            </div>
            <form action={saveTask} className="compactForm" key={editingTaskId || "new-task"}>
              <input name="id" type="hidden" value={editingTask?.id || ""} />
              <label>事项<input name="title" placeholder="例如：建档、准备住院包" required defaultValue={editingTask?.title || ""} /></label>
              <div className="twoCol">
                <label>截止日期<input name="dueDate" type="date" defaultValue={editingTask?.dueDate || ""} /></label>
                <label>材料备注<input name="materials" placeholder="身份证、医保卡等" defaultValue={editingTask?.materials || ""} /></label>
              </div>
              {editingTask ? <button className="softButton" type="button" onClick={() => setEditingTaskId(null)}>取消修改</button> : null}
              <button className="primaryButton" type="submit" disabled={busyAction === "task"}>
                {busyAction === "task" ? "保存中..." : editingTask ? "保存修改" : "记一件事"}
              </button>
            </form>
            <div className="recordList">
              {state.tasks.length ? state.tasks.map((task) => (
                <div className={`recordItem taskRecord ${task.done ? "done" : ""}`} key={task.id}>
                  <button
                    className="checkButton"
                    type="button"
                    disabled={busyAction === `toggle-task-${task.id}`}
                    onClick={() => toggleTask(task)}
                  >
                    {busyAction === `toggle-task-${task.id}` ? "同步中..." : task.done ? "已完成" : "待办"}
                  </button>
                  <div>
                    <strong>{task.title}</strong>
                    <span>截止：{dateLabel(task.dueDate || "")} · {task.materials || "没有备注"}</span>
                    <p className="metaText">{actorLabel(task.createdBy)}更新 · {updateLabel(task.updatedAt)}</p>
                  </div>
                  <div className="recordActions">
                    <button className="textButton" type="button" onClick={() => setEditingTaskId(task.id)}>修改</button>
                    <button
                      className="textButton"
                      type="button"
                      disabled={busyAction === `delete-task-${task.id}`}
                      onClick={() => removeTask(task.id)}
                    >
                      {busyAction === `delete-task-${task.id}` ? "删除中..." : "删除"}
                    </button>
                  </div>
                </div>
              )) : <p className="emptyText">还没有准备事项。</p>}
            </div>
          </article>
        </section>

        <section className="settingsSection">
          <article className="card panelCard">
            <div className="sectionTitle">
              <div>
                <p className="eyebrow">家庭设置</p>
                <h2>让两个人看到同一个孕期进度</h2>
              </div>
            </div>
            <form action={saveProfile} className="compactForm">
              <div className="twoCol">
                <label>家庭空间名<input name="familyName" defaultValue={state.profile.familyName} placeholder="例如：我们等小葡萄" /></label>
                <label>宝宝昵称<input name="babyName" defaultValue={state.profile.babyName} placeholder="例如：小葡萄" /></label>
                <label>预产期<input name="dueDate" type="date" defaultValue={state.profile.dueDate} /></label>
                <label>每日提醒时间<input name="dailyReminderTime" type="time" defaultValue={state.profile.dailyReminderTime || "20:30"} /></label>
              </div>
              <label>给宝宝的一句话<textarea name="letter" rows={3} defaultValue={state.profile.letter} placeholder="这句话会出现在未来的回忆册里。" /></label>
              <button className="primaryButton" type="submit" disabled={busyAction === "profile"}>
                {busyAction === "profile" ? "保存中..." : "保存家庭设置"}
              </button>
            </form>
          </article>
        </section>

        <section className="memorySection">
          <div className="sectionTitle">
            <div>
              <p className="eyebrow">回忆册</p>
              <h2>这一周，我们在慢慢靠近</h2>
            </div>
            <button className="softButton" type="button" onClick={() => window.print()}>打印 / 保存 PDF</button>
          </div>

          <div className="memoryBook">
            <article className="memoryPage">
              <p className="eyebrow">最近七天</p>
              <h3>{state.profile.babyName ? `写给 ${state.profile.babyName} 的一周` : "写给未来宝宝的一周"}</h3>
              <p>{latestNote?.motherNote || latestNote?.fatherNote || "这一页会自动收集最近七天的记录。先从今天开始吧。"}</p>
              {latestNote?.attachmentUrl ? <a className="textLink" href={latestNote.attachmentUrl} target="_blank" rel="noreferrer">查看本周附件</a> : null}
              <div className="memoryStats">
                <span>记录了 {weeklyEntries.length} 天</span>
                <span>产检 {weeklyCheckups.length} 次</span>
                <span>完成事项 {state.tasks.filter((task) => task.done).length} 件</span>
              </div>
            </article>

            <article className="memoryPage">
              <p className="eyebrow">小结</p>
              <h3>这一周的小小总结</h3>
              <p><strong>常见心情：</strong>{weeklyMood || "还没有足够记录"}</p>
              <p><strong>身体感受：</strong>{weeklyBody || "还没有足够记录"}</p>
              <p><strong>即将到来：</strong>{nextPlans.slice(0, 3).map((item) => `${dateLabel(item.date)} ${item.title}`).join("；") || "暂无安排"}</p>
              <p><strong>给宝宝：</strong>{state.profile.letter || "爸爸妈妈会慢慢把这段日子写满。"}</p>
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
