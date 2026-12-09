import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  ArrowDownToLine,
  Bookmark,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  FileJson,
  FilePenLine,
  Highlighter,
  ListVideo,
  NotebookPen,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { days, chapterMarkers } from "./course";
import Study from "./Study";
import LessonPlayer from "./LessonPlayer";
import {
  COURSE_ID,
  clockTime,
  downloadJson,
  parseTime,
  validateBackup,
  videoId,
} from "./toolData";
import type { Interval, Note, Segment } from "./toolData";
import { localDate } from "./progress";
import "./tools.css";

type Props = {
  page: string;
  day: number;
  setDay: (day: number) => void;
  go: (page: string) => void;
  data: any;
  update: (delta: any) => void;
  complete: (day: number) => void;
};
const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (v: string) =>
  new Date(v.length === 10 ? v + "T12:00:00" : v).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric" },
  );
function DaySelect({
  day,
  setDay,
  label = "Learning day",
}: Pick<Props, "day" | "setDay"> & { label?: string }) {
  return (
    <label className="tl-input">
      {label}
      <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
        {days.map((d, i) => (
          <option key={i} value={i + 1}>
            Day {pad(i + 1)} · {d.title}
          </option>
        ))}
      </select>
    </label>
  );
}

function NoteEditor({
  day,
  update,
  initial,
  onClose,
  compact = false,
}: {
  day: number;
  update: Props["update"];
  initial?: Note;
  onClose?: () => void;
  compact?: boolean;
}) {
  const [body, setBody] = useState(initial?.body ?? "");
  const [kind, setKind] = useState<Note["kind"]>(initial?.kind ?? "Note");
  const [topic, setTopic] = useState(initial?.day ?? day);
  const [msg, setMsg] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      setMsg("Write a note before saving.");
      return;
    }
    const entry: Note = {
      id: initial?.id ?? crypto.randomUUID(),
      body: body.trim(),
      day: topic,
      kind,
      updated: new Date().toISOString(),
    };
    update((previous: any) => ({
      notes: initial
        ? previous.notes.map((n: Note) => (n.id === entry.id ? entry : n))
        : [entry, ...previous.notes],
      activity: [...new Set([...previous.activity, localDate()])],
    }));
    setBody("");
    setMsg(kind + " saved.");
    onClose?.();
  }
  return (
    <form onSubmit={submit} className="tl-form">
      {!compact && <DaySelect day={topic} setDay={setTopic} label="Topic" />}
      <label className="tl-input">
        Entry type
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as Note["kind"])}
        >
          <option>Note</option>
          <option>Doubt</option>
        </select>
      </label>
      <label className="tl-input">
        {kind === "Note" ? "Your note" : "Your question"}
        <textarea
          rows={compact ? 4 : 5}
          maxLength={20000}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setMsg("");
          }}
          placeholder={
            kind === "Note"
              ? "What clicked for you today?"
              : "What would you like to understand?"
          }
        />
      </label>
      <div className="tl-actions">
        <button className="btn" type="submit">
          <Save size={15} />
          {initial ? "Save changes" : "Save " + kind.toLowerCase()}
        </button>
        {onClose && (
          <button className="tl-quiet" type="button" onClick={onClose}>
            Cancel
          </button>
        )}
      </div>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}

function VideoSettings({
  data,
  day,
  update,
  onSaved,
}: {
  data: any;
  day: number;
  update: Props["update"];
  onSaved?: () => void;
}) {
  const id = videoId(data.videoUrl)!;
  const current = days[day - 1];
  const original = id === COURSE_ID;
  const assigned =
    data.videoSegments[id + ":" + day] ??
    (original && current.start != null ? current : null);
  const [url, setUrl] = useState(data.videoUrl);
  const [start, setStart] = useState(assigned ? clockTime(assigned.start) : "");
  const [end, setEnd] = useState(
    assigned?.end != null ? clockTime(assigned.end) : "",
  );
  const [msg, setMsg] = useState("");
  function changeVideo(value: string) {
    const next = videoId(value);
    setUrl(value);
    setMsg("");
    if (next === videoId(url)) return;
    const s =
      data.videoSegments[next + ":" + day] ??
      (next === COURSE_ID && current.start != null ? current : null);
    setStart(s ? clockTime(s.start) : "");
    setEnd(s?.end != null ? clockTime(s.end) : "");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const next = videoId(url);
    const a = start.trim() ? parseTime(start) : null;
    const b = end.trim() ? parseTime(end) : null;
    if (!next) {
      setMsg("Enter a valid YouTube watch or share URL.");
      return;
    }
    if (
      (a !== null && !Number.isFinite(a)) ||
      (b !== null && (!Number.isFinite(b) || a === null || b <= a))
    ) {
      setMsg("Use seconds or HH:MM:SS. The end must be after the start.");
      return;
    }
    const key = next + ":" + day;
    const segments = { ...data.videoSegments };
    if (a !== null) segments[key] = { start: a, end: b };
    else delete segments[key];
    update({
      videoUrl: "https://www.youtube.com/watch?v=" + next,
      videoSegments: segments,
    });
    setMsg("Video settings saved.");
    onSaved?.();
  }
  return (
    <form className="tl-form" onSubmit={submit}>
      <label className="tl-input">
        Course video URL
        <input
          type="url"
          required
          value={url}
          onChange={(e) => changeVideo(e.target.value)}
        />
      </label>
      <div className="tl-pair">
        <label className="tl-input">
          Day {day} start
          <input
            placeholder="HH:MM:SS"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label className="tl-input">
          Day {day} end
          <input
            placeholder="End of video"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
      </div>
      <p className="tl-hint">
        Times apply to this day and video. Leave the start blank to use the
        published chapter when available.
      </p>
      <div>
        <button className="btn">
          <Save size={15} /> Save video settings
        </button>
      </div>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}

function VideoLesson(p: Props) {
  const { data, update, day, setDay } = p;
  const [edit, setEdit] = useState(false);
  const id = videoId(data.videoUrl)!;
  const lesson = days[day - 1];
  const [jump, setJump] = useState<{ day: number; time: number } | null>(null);
  const key = id + ":" + day;
  const s: Segment | null =
    data.videoSegments[key] ??
    (id === COURSE_ID && lesson.start != null
      ? { start: lesson.start, end: lesson.end ?? null }
      : null);
  const notes = (data.notes as Note[]).filter((n) => n.day === day);
  const intervals: Interval[] = data.watched[key] ?? [];
  const watched = intervals.reduce(
    (v, [a, b]) =>
      v + Math.max(0, Math.min(b, s?.end ?? b) - Math.max(a, s?.start ?? a)),
    0,
  );
  const finished = data.completed.includes(day);
  function save(position: number, next: Interval[], elapsed: number) {
    const today = localDate();
    update((old: any) => ({
      positions: { ...old.positions, [key]: position },
      watched: { ...old.watched, [key]: next },
      ...(elapsed > 0
        ? {
            minutes: {
              ...old.minutes,
              [today]: (old.minutes[today] ?? 0) + elapsed / 60,
            },
            activity: [...new Set([...old.activity, today])],
          }
        : {}),
    }));
  }
  return (
    <div className="tl-stack">
      <div className="tl-bar">
        <DaySelect day={day} setDay={setDay} />
        <button
          className="tl-quiet"
          onClick={() => setEdit(!edit)}
          aria-expanded={edit}
        >
          <Settings2 size={16} /> Edit video & times
        </button>
      </div>
      {edit && (
        <div className="panel tl-card">
          <h2>Lesson settings</h2>
          <VideoSettings key={key} {...p} onSaved={() => setEdit(false)} />
        </div>
      )}
      <div className="tl-video-grid">
        <div className="tl-stack">
          <div>
            <span className="tl-label">DAY {pad(day)}</span>
            <h2>{lesson.title}</h2>
          </div>
          {s ? (
            <LessonPlayer
              key={key + "-" + s.start + "-" + s.end}
              id={id}
              jump={jump?.day === day ? jump : null}
              segment={s}
              position={data.positions[key] ?? s.start}
              intervals={intervals}
              onSave={save}
            />
          ) : (
            <div className="panel tl-empty">
              <ListVideo />
              <h3>No video segment assigned</h3>
              <p>
                Use the lesson materials below or add a segment in the video
                settings.
              </p>
            </div>
          )}
          {id === COURSE_ID && s && (
            <div className="tl-chapters">
              <span className="tl-label">COURSE CHAPTERS</span>
              {chapterMarkers
                .filter(
                  (c) =>
                    c.start >= s.start && (s.end === null || c.start < s.end),
                )
                .map((c) => (
                  <button
                    key={c.start}
                    className="tl-chapter"
                    onClick={() => setJump({ day, time: c.start })}
                  >
                    <ListVideo size={15} />
                    <span>{c.title}</span>
                    <small>{clockTime(c.start)}</small>
                  </button>
                ))}
            </div>
          )}
          <div className="tl-actions tl-between">
            <span className="tl-muted">
              <Clock3 size={15} /> {Math.floor(watched / 60)} min watched
            </span>
            <button
              className="btn"
              disabled={finished}
              onClick={() => p.complete(day)}
            >
              <CheckCheck size={16} />
              {finished ? "Lesson completed" : "Mark lesson complete"}
            </button>
          </div>
        </div>
        <aside className="panel tl-card tl-note-side">
          <NotebookPen size={22} />
          <h2>Lesson notes</h2>
          <NoteEditor key={day} day={day} update={update} compact />
          {notes.slice(0, 2).map((n) => (
            <p key={n.id} className="tl-note-preview">
              {n.body}
            </p>
          ))}
          <button className="tl-link" onClick={() => p.go("Notebook")}>
            Open notebook <ChevronRight size={15} />
          </button>
        </aside>
      </div>
      <Study {...p} page="Lesson content" />
    </div>
  );
}

function Notebook(p: Props) {
  const [mode, setMode] = useState("All entries");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const notes: Note[] = p.data.notes;
  const search = query.trim().toLowerCase();
  const filtered = notes.filter(
    (n) =>
      (mode === "All entries" || n.kind === mode) &&
      (n.body + " " + days[n.day - 1].title + " Day " + n.day)
        .toLowerCase()
        .includes(search),
  );
  const bookmarks: number[] = p.data.bookmarks;
  const foundBookmarks = bookmarks.filter((d) =>
    days[d - 1].title.toLowerCase().includes(search),
  );
  const initial = notes.find((n) => n.id === editor);
  return (
    <div className="tl-stack">
      <div className="tl-bar">
        <div className="tl-search">
          <Search size={17} />
          <input
            aria-label="Search notes"
            placeholder="Search notes or topics…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tl-actions">
          <button
            className="tl-quiet"
            onClick={() =>
              downloadJson({ notes, bookmarks }, "python30-notebook.json")
            }
          >
            <ArrowDownToLine size={16} /> Export notes
          </button>
          <button className="btn" onClick={() => setEditor("new")}>
            <Plus size={17} /> New entry
          </button>
        </div>
      </div>
      <div className="tl-tabs">
        {["All entries", "Note", "Doubt", "Bookmarks"].map((t) => (
          <button
            className={mode === t ? "selected" : ""}
            key={t}
            onClick={() => setMode(t)}
          >
            {t === "Note" ? "Notes" : t === "Doubt" ? "Doubts" : t}
          </button>
        ))}
      </div>
      {editor && (
        <div className="panel tl-card">
          <h2>{initial ? "Edit entry" : "New notebook entry"}</h2>
          <NoteEditor
            key={editor}
            day={p.day}
            update={p.update}
            initial={initial}
            onClose={() => setEditor(null)}
          />
        </div>
      )}
      {mode === "Bookmarks" ? (
        foundBookmarks.length ? (
          foundBookmarks.map((d) => (
            <div key={d} className="panel tl-row">
              <Bookmark />
              <div>
                <small>Day {d}</small>
                <h3>{days[d - 1].title}</h3>
              </div>
              <button
                className="tl-quiet"
                onClick={() => {
                  p.setDay(d);
                  p.go("Cheat sheets");
                }}
              >
                Read sheet
              </button>
              <button
                className="tl-icon"
                aria-label={"Remove bookmark for " + days[d - 1].title}
                onClick={() =>
                  p.update({ bookmarks: bookmarks.filter((v) => v !== d) })
                }
              >
                <X size={18} />
              </button>
            </div>
          ))
        ) : (
          <Empty
            icon={<Bookmark />}
            title={search ? "No matching bookmarks" : "No bookmarks yet"}
            body="Bookmark a concept in Cheat sheets to keep it here."
          />
        )
      ) : filtered.length ? (
        filtered.map((n) => (
          <article className="panel tl-card" key={n.id}>
            <div className="tl-bar">
              <span className="tl-label">
                {n.kind.toUpperCase()} · DAY {pad(n.day)}
              </span>
              <small>{fmtDate(n.updated)}</small>
            </div>
            <h3>{days[n.day - 1].title}</h3>
            <p className="tl-note-body">{n.body}</p>
            <div className="tl-actions">
              <button className="tl-quiet" onClick={() => setEditor(n.id)}>
                <Pencil size={15} /> Edit
              </button>
              {deleting === n.id ? (
                <>
                  <button
                    className="tl-quiet"
                    onClick={() => {
                      p.update({ notes: notes.filter((x) => x.id !== n.id) });
                      setDeleting(null);
                      if (editor === n.id) setEditor(null);
                    }}
                  >
                    Confirm delete
                  </button>
                  <button
                    className="tl-quiet"
                    onClick={() => setDeleting(null)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button className="tl-quiet" onClick={() => setDeleting(n.id)}>
                  <Trash2 size={15} /> Delete
                </button>
              )}
            </div>
          </article>
        ))
      ) : (
        <Empty
          icon={<FilePenLine />}
          title={search ? "No matching entries" : "A fresh notebook"}
          body={
            search
              ? "Try another topic or phrase."
              : "Save an observation, a question, or a concept you want to revisit."
          }
        />
      )}
    </div>
  );
}

function Empty({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="panel tl-empty">
      {icon}
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

function Revision(p: Props) {
  const [tab, setTab] = useState("Due now");
  const list: { day: number; due: string; done: boolean }[] = p.data.revisions;
  const today = localDate();
  const select = (name: string) =>
    list
      .map((r, i) => ({ ...r, i }))
      .filter((r) =>
        name === "Completed"
          ? r.done
          : !r.done && (name === "Due now" ? r.due <= today : r.due > today),
      )
      .sort((a, b) => a.due.localeCompare(b.due));
  const scores: {
    day: number;
    score: number;
    details?: { day: number; correct: boolean }[];
    date: string;
  }[] = p.data.scores;
  const weak = new Set<number>();
  for (const score of [...scores].sort((a, b) =>
    a.date.localeCompare(b.date),
  )) {
    if (!score.details) {
      if (score.score < 70) weak.add(score.day);
      else weak.delete(score.day);
      continue;
    }
    const attempted = new Set(score.details.map((q) => q.day));
    for (const d of attempted) {
      if (score.details.some((q) => q.day === d && !q.correct)) weak.add(d);
      else weak.delete(d);
    }
  }
  const names = ["Due now", "Upcoming", "Completed"];
  return (
    <div className="tl-stack">
      <div className="panel tl-card tl-explainer">
        <RotateCcw />
        <div>
          <h2>Spaced repetition</h2>
          <p>
            After each completed lesson, recall the material after 1, 3, and 7
            days. Overdue reviews stay in your backlog.
          </p>
        </div>
      </div>
      <div className="tl-tabs">
        {names.map((t) => (
          <button
            className={t === tab ? "selected" : ""}
            key={t}
            onClick={() => setTab(t)}
          >
            {t} · {select(t).length}
          </button>
        ))}
      </div>
      {select(tab).length ? (
        select(tab).map((r) => (
          <div className="panel tl-row" key={r.i}>
            <CalendarDays />
            <div>
              <small>
                {r.due < today && !r.done ? "Overdue · " : ""}
                {fmtDate(r.due)} · Day {r.day}
              </small>
              <h3>{days[r.day - 1].title}</h3>
            </div>
            <button
              className="tl-quiet"
              onClick={() => {
                p.setDay(r.day);
                p.go("Video lessons");
              }}
            >
              Review lesson
            </button>
            {tab === "Due now" && (
              <button
                className="btn"
                onClick={() =>
                  p.update({
                    activity: [...new Set([...p.data.activity, today])],
                    revisions: list.map((x, i) =>
                      i === r.i ? { ...x, done: true } : x,
                    ),
                  })
                }
              >
                <Check size={16} /> Reviewed
              </button>
            )}
          </div>
        ))
      ) : (
        <Empty
          icon={<CheckCheck />}
          title={
            tab === "Due now"
              ? "Your review queue is clear"
              : tab === "Upcoming"
                ? "No upcoming reviews"
                : "No reviews completed yet"
          }
          body={
            tab === "Completed"
              ? "Completed recall sessions will appear here."
              : "Finish a lesson to schedule its revision sessions."
          }
        />
      )}
      <div className="panel tl-card">
        <Highlighter size={22} />
        <h2>Topics to revisit</h2>
        {weak.size ? (
          <div className="tl-actions">
            {Array.from(weak).map((d) => (
              <button
                className="tl-quiet"
                key={d}
                onClick={() => {
                  p.setDay(d);
                  p.go("Assessments");
                }}
              >
                Day {d} · {days[d - 1].title}
              </button>
            ))}
          </div>
        ) : (
          <p>Topics from missed assessment questions will appear here.</p>
        )}
      </div>
    </div>
  );
}

function Settings(p: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState<Record<string, any> | null>(null);
  async function restore(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setPending(null);
    setMsg("");
    if (!file) return;
    try {
      if (file.size > 8 * 1024 * 1024)
        throw new Error("Choose a backup smaller than 8 MB.");
      const raw = JSON.parse(await file.text());
      if (
        raw?.format !== "python30" ||
        raw?.version !== 1 ||
        !validateBackup(raw.data)
      )
        throw new Error("This file is not a valid Python30 version 1 backup.");
      setPending(raw.data);
    } catch (error) {
      setMsg(
        error instanceof SyntaxError
          ? "Could not read this JSON file."
          : error instanceof Error
            ? error.message
            : "Could not read the backup.",
      );
    }
  }
  return (
    <div className="tl-stack">
      <section className="panel tl-card">
        <Settings2 />
        <h2>Course preferences</h2>
        <DaySelect day={p.day} setDay={p.setDay} />
        <VideoSettings
          key={
            p.day +
            ":" +
            p.data.videoUrl +
            ":" +
            JSON.stringify(p.data.videoSegments)
          }
          {...p}
        />
      </section>
      <section className="panel tl-card">
        <FileJson />
        <h2>Backup & restore</h2>
        <p>
          Export your lessons, notes, study time, quiz history, and settings as
          a JSON file. Restoring a backup replaces your progress on this
          browser.
        </p>
        <div className="tl-actions">
          <button
            className="btn"
            onClick={() =>
              downloadJson(
                { format: "python30", version: 1, data: p.data },
                "python30-backup-" + localDate() + ".json",
              )
            }
          >
            <ArrowDownToLine size={16} /> Download backup
          </button>
          <button className="tl-quiet" onClick={() => input.current?.click()}>
            <Upload size={16} /> Restore backup
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={restore}
          />
        </div>
        {pending && (
          <div className="tl-restore">
            <p>
              Restore {pending.completed.length} completed lessons and{" "}
              {pending.notes.length} notebook entries?
            </p>
            <div className="tl-actions">
              <button
                className="btn"
                onClick={() => {
                  p.update(pending);
                  setPending(null);
                  setMsg("Backup restored.");
                }}
              >
                Replace local progress
              </button>
              <button className="tl-quiet" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {msg && <p role="status">{msg}</p>}
      </section>
    </div>
  );
}

export default function Tools(p: Props) {
  const descriptions: Record<string, string> = {
    "Video lessons":
      "Watch the course, capture ideas, and work through your daily lesson.",
    Notebook: "Your personal notes, questions, and bookmarked concepts.",
    Revision:
      "Keep concepts fresh with scheduled recall and targeted practice.",
    Settings: "Manage your course source, lesson times, and local backups.",
  };
  const content =
    p.page === "Video lessons" ? (
      <VideoLesson {...p} />
    ) : p.page === "Notebook" ? (
      <Notebook {...p} />
    ) : p.page === "Revision" ? (
      <Revision {...p} />
    ) : (
      <Settings {...p} />
    );
  return (
    <>
      <div className="heading">
        <div className="eyebrow">
          <span className="dot" />
          Learning workspace
        </div>
        <h1>
          {p.page === "Settings" ? "Settings & backup" : p.page}
          <span>.</span>
        </h1>
        <p>{descriptions[p.page]}</p>
      </div>
      {content}
    </>
  );
}
