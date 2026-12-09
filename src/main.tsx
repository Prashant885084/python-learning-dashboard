import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Terminal,
  LayoutDashboard,
  Map,
  MonitorPlay,
  Code2,
  Layers3,
  ClipboardCheck,
  NotebookPen,
  BookOpen,
  Sparkles,
  Settings,
  Menu,
  X,
  Flame,
  CalendarDays,
  ChevronRight,
  ArrowRight,
  Clock3,
  Target,
  Check,
  Video,
  Brain,
  RotateCcw,
  Flag,
  Plus,
  ChartNoAxesColumnIncreasing,
  CheckCheck,
  GraduationCap,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { days } from "./course";
import Study from "./Study";
import Tools from "./Tools";
import { defaultTools, validateBackup } from "./toolData";
import { localDate, offsetDate, streak, lessonProgress } from "./progress";
import "@fontsource-variable/dm-sans";
import "./style.css";
const groups = [
  {
    label: "Workspace",
    items: [
      ["Dashboard", LayoutDashboard],
      ["Curriculum", Map],
      ["Video lessons", MonitorPlay],
      ["Practice", Code2],
    ],
  },
  {
    label: "Study tools",
    items: [
      ["Revision", Layers3],
      ["Assessments", ClipboardCheck],
      ["Notebook", NotebookPen],
      ["Cheat sheets", BookOpen],
      ["Tutor", Sparkles],
    ],
  },
] as const;
const tasks = [
  { name: "Watch the lecture", time: 40, icon: Video, color: "purple" },
  { name: "Explore the concepts", time: 30, icon: Brain, color: "blue" },
  { name: "Practice coding", time: 90, icon: Code2, color: "mint" },
  { name: "Revise & assess", time: 20, icon: RotateCcw, color: "pink" },
];
const key = "python30.v1";
const pageNames: string[] = [
  ...groups.flatMap((group) => group.items.map((item) => item[0])),
  "Settings",
];
function routePage() {
  const slug = window.location.hash.slice(1);
  return (
    pageNames.find(
      (name) => name.toLowerCase().replaceAll(" ", "-") === slug,
    ) ?? "Dashboard"
  );
}
const initial = {
  ...defaultTools,
  day: 1,
  completed: [],
  tasks: {},
  minutes: {},
  activity: [],
  exercises: {},
  bookmarks: [],
  scores: [],
  revisions: [],
};
function App() {
  const [data, setData] = useState<any>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "null");
      return validateBackup(raw) ? raw : initial;
    } catch {
      return initial;
    }
  });
  const [page, setPage] = useState(routePage),
    [open, setOpen] = useState(false),
    [log, setLog] = useState(false),
    [value, setValue] = useState("30"),
    [error, setError] = useState("");
  const [timing, setTiming] = useState(false);
  useEffect(() => {
    if (!timing) return;
    let last = Date.now();
    const flush = () => {
      const now = Date.now(),
        minutes = Math.min(Math.max(0, now - last), 15000) / 60000;
      last = now;
      if (!minutes) return;
      const date = localDate();
      setData((old: any) => ({
        ...old,
        minutes: { ...old.minutes, [date]: (old.minutes[date] || 0) + minutes },
        activity: [...new Set([...old.activity, date])],
      }));
    };
    const hide = () => {
      if (document.hidden) setTiming(false);
    };
    const tick = setInterval(flush, 5000);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(tick);
      flush();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [timing]);
  const day = data.day,
    today = localDate();
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      setError(
        "Browser storage is full or unavailable. Export a backup in Settings.",
      );
    }
  }, [data]);
  function update(part: any) {
    setData((old: any) => ({
      ...old,
      ...(typeof part === "function" ? part(old) : part),
    }));
  }
  function active(old: any) {
    return [...new Set([...old.activity, localDate()])];
  }
  function complete(n: number) {
    update((old: any) => ({
      ...lessonProgress(n, old.completed, old.revisions),
      activity: active(old),
    }));
  }
  function setDay(n: number) {
    update({ day: n });
  }
  useEffect(() => {
    function sync() {
      const next = routePage();
      setPage(next);
      setOpen(false);
      if (next === "Video lessons") setTiming(false);
      window.scrollTo({ top: 0 });
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document.title = page + " · Python30";
  }, [page]);
  function go(name: string) {
    window.location.hash = name.toLowerCase().replaceAll(" ", "-");
    if (name === "Video lessons") setTiming(false);
    setPage(name);
    setOpen(false);
    window.scrollTo({ top: 0 });
    document.title = name + " · Python30";
  }
  function lesson(n: number) {
    setDay(n);
    go("Video lessons");
  }
  const props = { page, day, data, update, setDay, go, complete };
  const percent = Math.round((data.completed.length / 30) * 100),
    hours =
      (Object.values(data.minutes) as number[]).reduce((s, n) => s + n, 0) / 60,
    run = streak(data.activity);
  const count = tasks.filter((_, i) => data.tasks[day + "-" + i]).length;
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const date = offsetDate(i - 6);
    return {
      day: new Date(date + "T12:00:00").toLocaleDateString("en", {
        weekday: "short",
      }),
      minutes: data.minutes[date] || 0,
    };
  });
  const next = [...data.revisions]
    .filter((r) => !r.done)
    .sort((a, b) => a.due.localeCompare(b.due))[0];
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const named = (name: string) =>
    name === "Tutor"
      ? "Learning tutor"
      : name === "Practice"
        ? "Coding practice"
        : name;
  return (
    <div className="app">
      {open && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={open ? "side is-open" : "side"}>
        <div className="brand">
          <span>
            <Terminal size={26} />
          </span>
          Python<b>30</b>
        </div>
        <div className="navgroups">
          {groups.map((g) => (
            <div key={g.label}>
              <div className="eyebrow navlabel">{g.label}</div>
              {g.items.map(([name, Icon]) => (
                <button
                  key={name}
                  className={"navitem " + (page === name ? "active" : "")}
                  onClick={() => go(name)}
                >
                  <Icon size={18} />
                  {named(name)}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="sidefoot">
          <button
            className={"navitem " + (page === "Settings" ? "active" : "")}
            onClick={() => go("Settings")}
          >
            <Settings size={18} />
            Settings & backup
          </button>
          <div className="profile">
            <span>PL</span>
            <div>
              Personal workspace<small>Local profile</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <div>
            <button
              className="mobilemenu"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{named(page)}</b>
          </div>
          <div>
            <span className="date">
              <CalendarDays size={15} />
              {todayLabel}
            </span>
            <i />
            <span className="streak">
              <Flame size={15} />
              {run} day streak
            </span>
          </div>
        </header>
        <main>
          {error && <div role="alert">{error}</div>}
          {page === "Dashboard" ? (
            <>
              <div className="heading">
                <div className="eyebrow">
                  <span className="dot" />
                  Learning workspace
                </div>
                <h1>
                  Learning dashboard<span>.</span>
                </h1>
                <p>
                  Your daily space to learn, practice, and build with Python.
                </p>
              </div>
              <section className="hero">
                <div className="herobody">
                  <div className="daybadge">
                    <span /> DAY {String(day).padStart(2, "0")} OF 30
                  </div>
                  <h2>{days[day - 1].title}</h2>
                  <p>
                    {data.videoUrl === defaultTools.videoUrl
                      ? "CodeWithHarry"
                      : "Custom video"}{" "}
                    <span>·</span>{" "}
                    {data.videoUrl === defaultTools.videoUrl
                      ? "Python full course in Hindi"
                      : "Personal Python curriculum"}
                  </p>
                  <button onClick={() => lesson(day)}>
                    Continue learning <ArrowRight size={16} />
                  </button>
                </div>
                <img src="/workspace.svg" alt="" />
              </section>
              <div className="stats">
                {[
                  {
                    label: "Course progress",
                    val: percent + "%",
                    sub: data.completed.length + " of 30 days complete",
                    icon: Target,
                    cl: "purple",
                  },
                  {
                    label: "Learning streak",
                    val: run,
                    unit: run === 1 ? "day" : "days",
                    sub: "Consecutive study days",
                    icon: Flame,
                    cl: "peach",
                  },
                  {
                    label: "Study time",
                    val: Number(hours.toFixed(1)),
                    unit: "hrs",
                    sub: "of 90 hours planned",
                    icon: Clock3,
                    cl: "blue",
                  },
                  {
                    label: "Daily tasks",
                    val: count + " / 4",
                    sub: "Tasks completed today",
                    icon: CheckCheck,
                    cl: "mint",
                  },
                ].map((s) => (
                  <div className={"stat " + s.cl} key={s.label}>
                    <div>
                      <span className="tile">
                        <s.icon size={18} />
                      </span>
                      <span>{s.label}</span>
                    </div>
                    <strong>
                      {s.val} <small>{s.unit}</small>
                    </strong>
                    <p>{s.sub}</p>
                  </div>
                ))}
              </div>
              <div className="dashgrid">
                <section className="panel schedule">
                  <div className="panelhead">
                    <h2>
                      <ClipboardCheck />
                      Daily schedule
                    </h2>
                    <span className="pill">
                      <Clock3 size={12} /> 3 hours
                    </span>
                  </div>
                  <p className="subtext">
                    Your learning plan for day {String(day).padStart(2, "0")}.
                  </p>
                  <div className="taskrows">
                    {tasks.map((t, i) => {
                      const id = day + "-" + i,
                        done = data.tasks[id];
                      return (
                        <button
                          key={id}
                          className={"taskrow " + (done ? "finished" : "")}
                          onClick={() =>
                            update((old: any) => ({
                              tasks: { ...old.tasks, [id]: !old.tasks[id] },
                              activity: active(old),
                            }))
                          }
                          aria-pressed={!!done}
                        >
                          <span className={"tile " + t.color}>
                            <t.icon size={16} />
                          </span>
                          <b>{t.name}</b>
                          <small>{t.time} min</small>
                          <span className="checkbox">
                            {done && <Check size={11} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                <section className="panel journey">
                  <div className="panelhead">
                    <h2>
                      <Map />
                      30-day journey
                    </h2>
                    <button
                      aria-label="Open curriculum"
                      className="iconbtn"
                      onClick={() => go("Curriculum")}
                    >
                      <ArrowRight size={17} />
                    </button>
                  </div>
                  <p className="subtext">Select a day to open its lesson.</p>
                  <div className="days">
                    {days.map((_, i) => (
                      <button
                        key={i}
                        aria-label={"Open day " + (i + 1)}
                        className={
                          (day === i + 1 ? "current " : "") +
                          (data.completed.includes(i + 1) ? "done" : "")
                        }
                        onClick={() => lesson(i + 1)}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                  <div className="legend">
                    <span>
                      <i />
                      Current
                    </span>
                    <span>
                      <i />
                      Completed
                    </span>
                    <span>
                      <i />
                      Upcoming
                    </span>
                  </div>
                </section>
                <section className="panel">
                  <div className="panelhead">
                    <h2>
                      <ChartNoAxesColumnIncreasing />
                      Study activity
                    </h2>
                    <button className="pill" onClick={() => setLog(true)}>
                      <Plus size={13} />
                      Log time
                    </button>
                  </div>
                  <div className="activity-line">
                    <p className="subtext">
                      Minutes studied over the last 7 days.
                    </p>
                    <button
                      className="pill"
                      onClick={() => setTiming((v) => !v)}
                    >
                      <Clock3 size={12} />
                      {timing ? "Pause timer" : "Start timer"}
                    </button>
                  </div>
                  <ResponsiveContainer width="100%" height={150}>
                    <BarChart data={weekly}>
                      <CartesianGrid stroke="#34374b" vertical={false} />
                      <XAxis dataKey="day" stroke="#a8acc1" fontSize={11} />
                      <YAxis
                        width={26}
                        stroke="#a8acc1"
                        fontSize={11}
                        allowDecimals={false}
                      />
                      <Tooltip contentStyle={{ background: "#20253a" }} />
                      <Bar
                        dataKey="minutes"
                        fill="#c4b5fd"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </section>
                <section className="panel">
                  <div className="panelhead">
                    <h2>
                      <Layers3 />
                      Upcoming revision
                    </h2>
                    <button
                      className="iconbtn"
                      aria-label="View revisions"
                      onClick={() => go("Revision")}
                    >
                      <ArrowRight size={17} />
                    </button>
                  </div>
                  <div className="empty">
                    <GraduationCap />
                    <strong>
                      {next
                        ? days[next.day - 1].title
                        : "Your revision queue is clear"}
                    </strong>
                    <p>
                      {next
                        ? "Review on " + next.due
                        : "Complete a lesson to schedule its 1, 3, and 7-day reviews."}
                    </p>
                  </div>
                </section>
              </div>
            </>
          ) : ["Video lessons", "Notebook", "Revision", "Settings"].includes(
              page,
            ) ? (
            <Tools {...props} />
          ) : (
            <Study {...props} />
          )}
        </main>
      </div>
      {log && (
        <div className="overlay">
          <form
            className="panel dialog"
            onSubmit={(e) => {
              e.preventDefault();
              update((old: any) => ({
                minutes: {
                  ...old.minutes,
                  [today]: (old.minutes[today] || 0) + Number(value),
                },
                activity: active(old),
              }));
              setLog(false);
            }}
          >
            <div className="panelhead">
              <h2>
                <Flag />
                Log study time
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setLog(false)}
              >
                <X />
              </button>
            </div>
            <label>
              Minutes studied today
              <input
                autoFocus
                className="field"
                type="number"
                min="1"
                max="1440"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
            <button className="btn">Save time</button>
          </form>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
