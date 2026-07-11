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

type ViewKey = "today" | "record" | "plan" | "us";

const asset = (name: string) => `/design-assets/${name}`;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function dateLabel(date: string) {
  if (!date) return "未设置";
  return new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(new Date(`${date}T00:00:00`));
}

function dateWithWeekday(date: string) {
  if (!date) return "未设置";
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(new Date(`${date}T00:00:00`));
}

function shortDate(date: string) {
  if (!date) return "--";
  const target = new Date(`${date}T00:00:00`);
  return `${target.getMonth() + 1}/${target.getDate()}`;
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
    days,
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

function timeLabel(value: string) {
  return value ? value.slice(0, 5) : "20:30";
}

export function HomeClient({ session, logoutAction }: { session: SimpleSession; logoutAction: () => Promise<void> }) {
  const [state, setState] = useState<FamilyState | null>(null);
  const [activeView, setActiveView] = useState<ViewKey>("today");
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [editingCheckupId, setEditingCheckupId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dailyFormRef = useRef<HTMLFormElement | null>(null);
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

  function goRecord(date = todayISO()) {
    setSelectedDate(date);
    setActiveView("record");
    window.setTimeout(() => dailyFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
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
      showNotice("error", "没有复制成功，可以从下方手动复制邀请。");
    }
  }

  if (!state) {
    return <main className="loading">正在打开你们的家庭空间...</main>;
  }

  const recentDates = Array.from({ length: 10 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (9 - index));
    return date.toISOString().slice(0, 10);
  });
  const info = pregnancyInfo(state.profile.dueDate);
  const weeklyEntries = state.entries
    .filter((entry) => withinLastDays(entry.date, 7))
    .sort((a, b) => b.date.localeCompare(a.date));
  const weeklyCheckups = state.checkups.filter((checkup) => withinLastDays(checkup.date, 7));
  const nextCheckup = state.checkups
    .filter((checkup) => checkup.nextDate && checkup.nextDate >= todayISO())
    .sort((a, b) => (a.nextDate || "").localeCompare(b.nextDate || ""))[0];
  const openTasks = state.tasks.filter((task) => !task.done).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
  const nextPlans = [
    ...state.checkups.filter((checkup) => checkup.nextDate).map((checkup) => ({
      date: checkup.nextDate || "",
      title: `下次产检：${checkup.item}`,
      kind: "产检"
    })),
    ...state.tasks.filter((task) => !task.done && task.dueDate).map((task) => ({
      date: task.dueDate || "",
      title: `准备事项：${task.title}`,
      kind: "准备"
    }))
  ].filter((item) => item.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const todayEntry = state.entries.find((entry) => entry.date === todayISO());
  const weeklyMood = topItems(weeklyEntries.flatMap((entry) => entry.mood));
  const weeklyBody = topItems(weeklyEntries.flatMap((entry) => entry.body));
  const latestNote = weeklyEntries.find((entry) => entry.motherNote || entry.fatherNote);
  const latestUpdates = [
    ...state.entries.map((entry) => ({ id: `entry-${entry.id}`, type: "每日记录", title: dateLabel(entry.date), actor: entry.createdBy, updatedAt: entry.updatedAt })),
    ...state.checkups.map((checkup) => ({ id: `checkup-${checkup.id}`, type: "产检", title: checkup.item, actor: checkup.createdBy, updatedAt: checkup.updatedAt })),
    ...state.tasks.map((task) => ({ id: `task-${task.id}`, type: "准备", title: task.title, actor: task.createdBy, updatedAt: task.updatedAt }))
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const motherDone = Boolean(todayEntry?.motherNote || todayEntry?.body.length || todayEntry?.mood.length);
  const fatherDone = Boolean(todayEntry?.fatherNote);
  const navItems: { key: ViewKey; label: string; hint: string }[] = [
    { key: "today", label: "今日", hint: "首页、孕周、近期安排" },
    { key: "record", label: "记录", hint: "每日记录、时间线、回忆册" },
    { key: "plan", label: "计划", hint: "产检记录、准备事项" },
    { key: "us", label: "我们", hint: "协作、邀请、家庭设置" }
  ];
  const inviteUrl = typeof window !== "undefined" ? window.location.origin : "";
  const inviteText = `邀请你加入「${state.profile.familyName || "小小来临"}」：${inviteUrl}，邀请码 XIAO2026`;

  const renderDailyForm = (compact = false) => (
    <form action={saveDemoEntry} className={`diaryForm ${compact ? "compactDiary" : ""}`} key={selectedDate} ref={dailyFormRef}>
      <div className="sectionHead">
        <div>
          <span className="kicker">今日记录</span>
          <h2>{dateLabel(selectedDate)}，{selectedEntry ? "修改这一天" : "写下这一天"}</h2>
        </div>
        <button className="ghostButton smallButton" type="button" onClick={() => setSelectedDate(todayISO())}>回到今天</button>
      </div>

      <div className="fieldGroup">
        <label>身体感受<input name="body" placeholder="例如：胃口不错、腰酸、睡得浅" defaultValue={selectedEntry?.body.join("，")} /></label>
        <label>心情<input name="mood" placeholder="例如：轻松、期待、有点紧张" defaultValue={selectedEntry?.mood.join("，")} /></label>
      </div>

      <div className="fieldGroup three">
        <label>早餐<input name="breakfast" defaultValue={selectedEntry?.breakfast} /></label>
        <label>午餐<input name="lunch" defaultValue={selectedEntry?.lunch} /></label>
        <label>晚餐<input name="dinner" defaultValue={selectedEntry?.dinner} /></label>
      </div>

      <label>想吃 / 忌口<input name="cravings" placeholder="想吃的、需要少吃的，都可以记一下" defaultValue={selectedEntry?.cravings} /></label>
      <label>妈妈想写<textarea name="motherNote" rows={compact ? 3 : 4} placeholder="身体、心情，或者今天想留给宝宝的话" defaultValue={selectedEntry?.motherNote} /></label>
      <label>爸爸想写<textarea name="fatherNote" rows={compact ? 2 : 3} placeholder="补一句陪伴、观察或准备进度" defaultValue={selectedEntry?.fatherNote} /></label>
      <label>照片 / 附件链接<input name="attachmentUrl" defaultValue={selectedEntry?.attachmentUrl} placeholder="先粘贴图片或文件链接，后续再接上传" /></label>
      {selectedEntry?.attachmentUrl ? <a className="textLink" href={selectedEntry.attachmentUrl} target="_blank" rel="noreferrer">查看这天附件</a> : null}
      <label className="checkboxLabel">
        <input name="visibility" type="checkbox" value="private" defaultChecked={selectedEntry?.visibility === "private"} />
        这一天仅我可见
      </label>
      <button className="primaryButton wideButton" type="submit" disabled={busyAction === "daily"}>
        {busyAction === "daily" ? "保存中..." : selectedEntry ? "保存修改" : "保存这一天"}
      </button>
    </form>
  );

  const renderMemoryBook = () => (
    <section className="pageBlock memoryBlock">
      <div className="sectionHead">
        <div>
          <span className="kicker">回忆册</span>
          <h2>这一周，我们慢慢靠近</h2>
        </div>
        <button className="ghostButton" type="button" onClick={() => window.print()}>打印 / 保存 PDF</button>
      </div>
      <div className="memoryPreview">
        <div className="memoryImages" aria-label="这一周的回忆图片">
          <img src={asset("memory-food.png")} alt="本周饮食记录" />
          <img src={asset("memory-note.png")} alt="本周手写记录" />
          <img src={asset("memory-ultrasound.png")} alt="本周产检记录" />
        </div>
        <article className="memoryText">
          <h3>{state.profile.babyName ? `写给 ${state.profile.babyName} 的一周` : "写给未来宝宝的一周"}</h3>
          <p>{latestNote?.motherNote || latestNote?.fatherNote || "这一页会自动收集最近七天的记录。先从今天开始吧。"}</p>
          <div className="tagRow">
            <span>记录 {weeklyEntries.length} 天</span>
            <span>产检 {weeklyCheckups.length} 次</span>
            <span>完成事项 {state.tasks.filter((task) => task.done).length} 件</span>
          </div>
          <div className="summaryList">
            <p><strong>常见心情：</strong>{weeklyMood || "还没有足够记录"}</p>
            <p><strong>身体感受：</strong>{weeklyBody || "还没有足够记录"}</p>
            <p><strong>即将到来：</strong>{nextPlans.slice(0, 2).map((item) => `${dateLabel(item.date)} ${item.title}`).join("；") || "暂无安排"}</p>
            <p><strong>给宝宝：</strong>{state.profile.letter || "爸爸妈妈会慢慢把这段日子写满。"}</p>
          </div>
        </article>
      </div>
    </section>
  );

  return (
    <main className="appShell">
      {notice ? (
        <div className={`saveToast ${notice.tone}`} role="status" aria-live="polite">
          <span>{notice.tone === "success" ? "已同步" : "需要重试"}</span>
          <strong>{notice.text}</strong>
        </div>
      ) : null}

      <section className="phoneSurface">
        <header className="topBar">
          <button className="brandButton" type="button" onClick={() => setActiveView("today")} aria-label="回到今日">
            <strong>小小来临</strong>
            <span>我们一起，迎接小小的到来</span>
          </button>
          <button className="familyLink" type="button" onClick={() => setActiveView("us")}>
            <img src={asset("family-avatars.png")} alt="妈妈和爸爸" />
            <span>家庭设置</span>
          </button>
        </header>

        <div className="screenStack">
          {activeView === "today" ? (
            <section className="viewPanel">
              <div className="heroDiary">
                <div className="heroText">
                  <p>{dateWithWeekday(todayISO())}</p>
                  <h1>{info ? <>我们在一起的第 <span>{info.days}</span> 天</> : "先设置预产期"}</h1>
                  <p>{info ? `距离预产期还有 ${info.left} 天` : "设置宝宝昵称和预产期后，会显示你们的孕期进度。"}</p>
                </div>
                <img className="heroImage" src={asset("ultrasound-polaroid.png")} alt="B 超照片" />
              </div>

              <section className="progressPanel">
                <div>
                  <span className="kicker">孕期进度</span>
                  <h2>{info ? `孕 ${info.week} 周 + ${info.day} 天` : "还没有设置"}</h2>
                  <p>{state.profile.babyName ? `${state.profile.babyName} 正在慢慢靠近，今天也值得记下来。` : "宝宝昵称设置好以后，这里会更像你们自己的小日记。"}</p>
                </div>
                <img src={asset("lemon-week.png")} alt="孕周大小示意" />
              </section>

              <button className="primaryButton heroAction" type="button" onClick={() => goRecord(todayISO())}>
                写下今天
              </button>
              <p className="actionHint">记录身体、心情、陪伴与准备，留住我们的小小日常</p>

              <section className="pageBlock todayRecord">
                <div className="sectionHead">
                  <h2>今天的记录</h2>
                  <button className="textButton" type="button" onClick={() => goRecord(todayISO())}>{todayEntry ? "去修改" : "去记录"}</button>
                </div>
                <div className="coupleRows">
                  <article>
                    <span className="avatarText">妈</span>
                    <div>
                      <strong>{motherDone ? "妈妈已记录心情" : "妈妈还没记录"}</strong>
                      <p>{todayEntry?.motherNote || todayEntry?.body.join("、") || "身体、心情和饮食，都可以轻轻写一点。"}</p>
                    </div>
                    <time>{todayEntry ? updateLabel(todayEntry.updatedAt) : ""}</time>
                  </article>
                  <article>
                    <span className="avatarText warm">爸</span>
                    <div>
                      <strong>{fatherDone ? "爸爸已补一句" : "爸爸待补一句"}</strong>
                      <p>{todayEntry?.fatherNote || "爸爸也来写一句吧，记录我们的这一天。"}</p>
                    </div>
                    <button className="textButton" type="button" onClick={() => goRecord(todayISO())}>去记录</button>
                  </article>
                </div>
              </section>

              <section className="pageBlock memoryStrip">
                <div className="sectionHead">
                  <h2>这一周的回忆</h2>
                  <button className="textButton" type="button" onClick={() => setActiveView("record")}>查看回忆册</button>
                </div>
                <div className="memoryImages">
                  <img src={asset("memory-food.png")} alt="妈妈的食谱" />
                  <img src={asset("memory-note.png")} alt="审计测试记录" />
                  <img src={asset("memory-ultrasound.png")} alt="产检一次" />
                </div>
                <p>这一周，我们慢慢靠近小小的每一次心跳。</p>
              </section>

              <section className="splitPreview">
                <article className="softPanel">
                  <span className="kicker">近期安排</span>
                  <h3>{nextPlans[0] ? nextPlans[0].title : "暂无临近安排"}</h3>
                  <p>{nextPlans[0] ? `${dateLabel(nextPlans[0].date)} · ${reminderText(nextPlans[0].date)}` : "产检和准备事项会出现在这里。"}</p>
                </article>
                <article className="softPanel">
                  <span className="kicker">伴侣动态</span>
                  <h3>{latestUpdates[0] ? `${actorLabel(latestUpdates[0].actor)}更新了${latestUpdates[0].type}` : "还没有动态"}</h3>
                  <p>{latestUpdates[0] ? `${latestUpdates[0].title} · ${updateLabel(latestUpdates[0].updatedAt)}` : "两个人的保存动作会在这里同步。"}</p>
                </article>
              </section>
            </section>
          ) : null}

          {activeView === "record" ? (
            <section className="viewPanel">
              <div className="pageIntro">
                <span className="kicker">记录</span>
                <h1>把每天写成以后会想念的小页</h1>
                <p>可以点过去某一天补记，也可以修改已经保存的记录。</p>
              </div>

              <section className="pageBlock datePickerBlock">
                <div className="sectionHead">
                  <h2>选择日期</h2>
                  <span className="softPill">{selectedDate === todayISO() ? "今天" : dateLabel(selectedDate)}</span>
                </div>
                <div className="dateRail">
                  {recentDates.map((date) => {
                    const entry = state.entries.find((item) => item.date === date);
                    return (
                      <button
                        className={`dateChip ${entry ? "filled" : ""} ${date === selectedDate ? "selected" : ""}`}
                        key={date}
                        onClick={() => setSelectedDate(date)}
                        type="button"
                      >
                        <strong>{date === todayISO() ? "今天" : shortDate(date)}</strong>
                        <span>{entry ? "已记录" : "未记录"}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {renderDailyForm()}

              <section className="pageBlock timelineBlock">
                <div className="sectionHead">
                  <h2>历史时间线</h2>
                  <span className="softPill">{state.entries.length} 天</span>
                </div>
                <div className="timelineList">
                  {state.entries.length ? state.entries
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((entry) => (
                      <button className="timelineItem" type="button" key={entry.id} onClick={() => goRecord(entry.date)}>
                        <time>{dateLabel(entry.date)}</time>
                        <strong>{entry.mood.concat(entry.body).slice(0, 3).join("、") || "一页记录"}</strong>
                        <p>{entry.motherNote || entry.fatherNote || "点击查看和修改这一天"}</p>
                      </button>
                    )) : <p className="emptyText">还没有每日记录。今天写第一条就好。</p>}
                </div>
              </section>

              {renderMemoryBook()}
            </section>
          ) : null}

          {activeView === "plan" ? (
            <section className="viewPanel">
              <div className="pageIntro">
                <span className="kicker">计划</span>
                <h1>产检和准备事项，轻轻排在一起</h1>
                <p>不做复杂项目管理，只把最近要做的事情放清楚。</p>
              </div>

              <section className="pageBlock agendaBlock">
                <div className="sectionHead">
                  <h2>近期安排</h2>
                  <span className="softPill">{nextPlans.length ? `${nextPlans.length} 项` : "暂无"}</span>
                </div>
                <div className="agendaList">
                  {nextCheckup ? (
                    <article className="agendaItem highlight">
                      <span>产检</span>
                      <strong>{dateLabel(nextCheckup.nextDate || "")} · {nextCheckup.item}</strong>
                      <p>{nextCheckup.hospital || "医院待补充"} · {reminderText(nextCheckup.nextDate || "")}</p>
                    </article>
                  ) : null}
                  {openTasks.slice(0, 3).map((task) => (
                    <article className="agendaItem" key={task.id}>
                      <span>准备</span>
                      <strong>{task.title}</strong>
                      <p>{dateLabel(task.dueDate || "")} · {task.materials || "没有备注"}</p>
                    </article>
                  ))}
                  {!nextCheckup && !openTasks.length ? <p className="emptyText">还没有安排。先记下一次产检或准备事项。</p> : null}
                </div>
              </section>

              <section className="pageBlock">
                <div className="sectionHead">
                  <div>
                    <span className="kicker">产检记录</span>
                    <h2>{editingCheckup ? "修改产检" : "新增产检"}</h2>
                  </div>
                  {editingCheckup ? <button className="ghostButton smallButton" type="button" onClick={() => setEditingCheckupId(null)}>取消</button> : null}
                </div>
                <form action={saveCheckup} className="compactForm" key={editingCheckupId || "new-checkup"}>
                  <input name="id" type="hidden" value={editingCheckup?.id || ""} />
                  <div className="fieldGroup">
                    <label>检查日期<input name="date" type="date" required defaultValue={editingCheckup?.date || ""} /></label>
                    <label>下次检查<input name="nextDate" type="date" defaultValue={editingCheckup?.nextDate || ""} /></label>
                  </div>
                  <label>项目<input name="item" placeholder="例如：NT、B超、糖耐" required defaultValue={editingCheckup?.item || ""} /></label>
                  <label>医院 / 科室<input name="hospital" placeholder="例如：妇产科" defaultValue={editingCheckup?.hospital || ""} /></label>
                  <label>报告链接<input name="reportUrl" placeholder="先粘贴报告图片或文件链接" defaultValue={editingCheckup?.reportUrl || ""} /></label>
                  <label>医生嘱咐<textarea name="note" rows={3} defaultValue={editingCheckup?.note || ""} /></label>
                  <button className="primaryButton wideButton" type="submit" disabled={busyAction === "checkup"}>
                    {busyAction === "checkup" ? "保存中..." : editingCheckup ? "保存修改" : "保存产检"}
                  </button>
                </form>

                <div className="recordList">
                  {state.checkups.length ? state.checkups
                    .slice()
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((checkup) => (
                      <article className="recordItem" key={checkup.id}>
                        <div>
                          <span>{dateLabel(checkup.date)} · {checkup.hospital || "未填写医院"}</span>
                          <strong>{checkup.item}</strong>
                          <p>{checkup.note || "暂无医生嘱咐"}</p>
                          <p className="metaText">{actorLabel(checkup.createdBy)}更新 · {updateLabel(checkup.updatedAt)}</p>
                          {checkup.reportUrl ? <a className="textLink" href={checkup.reportUrl} target="_blank" rel="noreferrer">查看报告</a> : null}
                        </div>
                        <div className="recordActions">
                          <button className="textButton" type="button" onClick={() => setEditingCheckupId(checkup.id)}>修改</button>
                          <button className="textButton danger" type="button" disabled={busyAction === `delete-checkup-${checkup.id}`} onClick={() => removeCheckup(checkup.id)}>
                            {busyAction === `delete-checkup-${checkup.id}` ? "删除中..." : "删除"}
                          </button>
                        </div>
                      </article>
                    )) : <p className="emptyText">还没有产检记录。</p>}
                </div>
              </section>

              <section className="pageBlock">
                <div className="sectionHead">
                  <div>
                    <span className="kicker">准备事项</span>
                    <h2>{editingTask ? "修改事项" : "新增事项"}</h2>
                  </div>
                  {editingTask ? <button className="ghostButton smallButton" type="button" onClick={() => setEditingTaskId(null)}>取消</button> : null}
                </div>
                <form action={saveTask} className="compactForm" key={editingTaskId || "new-task"}>
                  <input name="id" type="hidden" value={editingTask?.id || ""} />
                  <label>事项<input name="title" placeholder="例如：建档、准备住院包" required defaultValue={editingTask?.title || ""} /></label>
                  <div className="fieldGroup">
                    <label>截止日期<input name="dueDate" type="date" defaultValue={editingTask?.dueDate || ""} /></label>
                    <label>材料备注<input name="materials" placeholder="身份证、医保卡等" defaultValue={editingTask?.materials || ""} /></label>
                  </div>
                  <button className="primaryButton wideButton" type="submit" disabled={busyAction === "task"}>
                    {busyAction === "task" ? "保存中..." : editingTask ? "保存修改" : "记一件事"}
                  </button>
                </form>

                <div className="recordList">
                  {state.tasks.length ? state.tasks.map((task) => (
                    <article className={`recordItem taskRecord ${task.done ? "done" : ""}`} key={task.id}>
                      <button className="checkButton" type="button" disabled={busyAction === `toggle-task-${task.id}`} onClick={() => toggleTask(task)}>
                        {busyAction === `toggle-task-${task.id}` ? "同步中..." : task.done ? "已完成" : "待办"}
                      </button>
                      <div>
                        <strong>{task.title}</strong>
                        <span>截止：{dateLabel(task.dueDate || "")} · {task.materials || "没有备注"}</span>
                        <p className="metaText">{actorLabel(task.createdBy)}更新 · {updateLabel(task.updatedAt)}</p>
                      </div>
                      <div className="recordActions">
                        <button className="textButton" type="button" onClick={() => setEditingTaskId(task.id)}>修改</button>
                        <button className="textButton danger" type="button" disabled={busyAction === `delete-task-${task.id}`} onClick={() => removeTask(task.id)}>
                          {busyAction === `delete-task-${task.id}` ? "删除中..." : "删除"}
                        </button>
                      </div>
                    </article>
                  )) : <p className="emptyText">还没有准备事项。</p>}
                </div>
              </section>
            </section>
          ) : null}

          {activeView === "us" ? (
            <section className="viewPanel">
              <div className="pageIntro">
                <span className="kicker">我们</span>
                <h1>{state.profile.familyName || "我们的家庭空间"}</h1>
                <p>{roleLabel(session.role)} · {session.displayName} 正在使用。邀请码仍是 XIAO2026。</p>
              </div>

              <section className="pageBlock inviteBlock">
                <div>
                  <span className="kicker">分享邀请</span>
                  <h2>让另一半在微信里加入</h2>
                  <p>复制邀请内容或调起系统分享，对方用同一个邀请码进入。</p>
                </div>
                <button className="primaryButton wideButton" type="button" onClick={shareInvite}>分享邀请</button>
                <p className="inviteCode">邀请码：<strong>XIAO2026</strong></p>
                <label className="inviteCopy">
                  手动复制
                  <textarea readOnly rows={3} value={inviteText} />
                </label>
              </section>

              <section className="pageBlock activityBlock">
                <div className="sectionHead">
                  <h2>协作动态</h2>
                  <span className="softPill">{latestUpdates.length} 条</span>
                </div>
                <div className="activityList">
                  {latestUpdates.length ? latestUpdates.slice(0, 12).map((item) => (
                    <article className="activityItem" key={item.id}>
                      <span>{actorLabel(item.actor).slice(0, 1)}</span>
                      <div>
                        <strong>{actorLabel(item.actor)}更新了{item.type}</strong>
                        <p>{item.title} · {updateLabel(item.updatedAt)}</p>
                      </div>
                    </article>
                  )) : <p className="emptyText">还没有协作动态。</p>}
                </div>
              </section>

              <section className="pageBlock">
                <div className="sectionHead">
                  <div>
                    <span className="kicker">宝宝信息、提醒和家庭设置</span>
                    <h2>让两个人看到同一个孕期进度</h2>
                  </div>
                </div>
                <form action={saveProfile} className="compactForm">
                  <div className="fieldGroup">
                    <label>家庭空间名<input name="familyName" defaultValue={state.profile.familyName} placeholder="例如：我们等小葡萄" /></label>
                    <label>宝宝昵称<input name="babyName" defaultValue={state.profile.babyName} placeholder="例如：小葡萄" /></label>
                  </div>
                  <div className="fieldGroup">
                    <label>预产期<input name="dueDate" type="date" defaultValue={state.profile.dueDate} /></label>
                    <label>每日提醒时间<input name="dailyReminderTime" type="time" defaultValue={timeLabel(state.profile.dailyReminderTime)} /></label>
                  </div>
                  <label>给宝宝的一句话<textarea name="letter" rows={3} defaultValue={state.profile.letter} placeholder="这句话会出现在未来的回忆册里。" /></label>
                  <button className="primaryButton wideButton" type="submit" disabled={busyAction === "profile"}>
                    {busyAction === "profile" ? "保存中..." : "保存家庭设置"}
                  </button>
                </form>
              </section>

              <form action={logoutAction} className="logoutForm">
                <button className="ghostButton wideButton" type="submit">切换妈妈 / 爸爸身份</button>
              </form>
            </section>
          ) : null}
        </div>

        <nav className="bottomNav" aria-label="主要导航">
          {navItems.map((item) => (
            <button className={activeView === item.key ? "active" : ""} type="button" key={item.key} onClick={() => setActiveView(item.key)} aria-current={activeView === item.key ? "page" : undefined}>
              <span>{item.label.slice(0, 1)}</span>
              <strong>{item.label}</strong>
              <small>{item.hint}</small>
            </button>
          ))}
        </nav>
      </section>
    </main>
  );
}
