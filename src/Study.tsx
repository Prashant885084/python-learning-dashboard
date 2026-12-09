import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Lightbulb,
  ListChecks,
  Printer,
  Search,
  Terminal,
} from "lucide-react";
import {
  exerciseCue,
  days,
  formatTime,
  questionsFor,
  sourceUrl,
} from "./course";
import { localDate } from "./progress";
import "./study.css";

type Props = {
  page: string;
  day: number;
  setDay: (n: number) => void;
  go: (s: string) => void;
  data: any;
  update: (patch: any) => void;
};
type Lesson = (typeof days)[number];
const pad = (n: number) => String(n).padStart(2, "0");
const levels = ["Warm-up", "Foundation", "Application", "Challenge", "Stretch"];
const active = (data: any) => [
  ...new Set<string>([...data.activity, localDate()]),
];
function DaySelect({ day, setDay }: Pick<Props, "day" | "setDay">) {
  return (
    <label className="study-select">
      Learning day
      <select
        aria-label="Learning day"
        value={day}
        onChange={(e) => setDay(Number(e.target.value))}
      >
        {days.map((d) => (
          <option key={d.day} value={d.day}>
            Day {pad(d.day)} · {d.title}
          </option>
        ))}
      </select>
    </label>
  );
}
function Heading({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="heading">
      <h1>
        {title}
        <span>.</span>
      </h1>
      <p>{desc}</p>
    </div>
  );
}
function Notes({ d }: { d: Lesson }) {
  return (
    <div className="study-notes">
      <p>{d.explanation}</p>
      <h4>Syntax in context</h4>
      <pre>
        <code>{d.example}</code>
      </pre>
      <h4>Common mistake</h4>
      <p>{d.mistake}</p>
      <h4>Remember the difference</h4>
      <p>{d.difference}</p>
      <h4>Quick revision</h4>
      <p>{d.reason}</p>
    </div>
  );
}
function Curriculum({ data, go, setDay }: Props) {
  const [filter, select] = useState("All days");
  const filtered = days.filter(
    (d) =>
      filter === "All days" ||
      data.completed.includes(d.day) === (filter === "Completed"),
  );
  return (
    <>
      <Heading
        title="30-day curriculum"
        desc="Follow the course in sequence, from your first script to the final project."
      />
      <div className="study-bar">
        <span className="study-source">
          <BookOpen size={16} />
          <a href={sourceUrl} target="_blank" rel="noreferrer">
            CodeWithHarry · Hindi course
          </a>
        </span>
        <label className="study-select">
          Show
          <select value={filter} onChange={(e) => select(e.target.value)}>
            {["All days", "Upcoming", "Completed"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="study-list">
        {filtered.map((d) => (
          <button
            className="panel study-day"
            key={d.day}
            onClick={() => {
              setDay(d.day);
              go("Video lessons");
            }}
          >
            <span className="study-num">
              {data.completed.includes(d.day) ? (
                <Check size={20} />
              ) : (
                pad(d.day)
              )}
            </span>
            <span className="study-grow">
              <strong>{d.title}</strong>
              <small>{d.objective}</small>
            </span>
            <span className="study-time">{formatTime(d.start)}</span>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      {!filtered.length && (
        <p className="panel">No lessons in this view yet.</p>
      )}
    </>
  );
}
function LessonContent(p: Props) {
  const d = days[p.day - 1],
    checks = [
      d.objective,
      "Trace the syntax example without running it.",
      "Explain the common mistake in your own words.",
    ];
  return (
    <div className="study-list">
      <section className="panel">
        <div className="study-kicker">Course segment</div>
        <h2>{d.chapter}</h2>
        <p>
          Published chapter range {formatTime(d.start)} – {formatTime(d.end)} in
          the original course.
        </p>
        <h3>Learning objective</h3>
        <p>{d.objective}</p>
      </section>
      <section className="panel">
        <div className="study-kicker">Supplementary learning notes</div>
        <h2>{d.title}</h2>
        <Notes d={d} />
      </section>
      <section className="panel">
        <h2>Revision checklist</h2>
        {checks.map((line, i) => {
          const id = "review-" + p.day + "-" + i;
          return (
            <label key={id} className="study-check">
              <input
                type="checkbox"
                checked={!!p.data.tasks[id]}
                onChange={() =>
                  p.update({
                    tasks: { ...p.data.tasks, [id]: !p.data.tasks[id] },
                    activity: active(p.data),
                  })
                }
              />
              {line}
            </label>
          );
        })}
        <div className="study-actions">
          <button className="btn" onClick={() => p.go("Practice")}>
            <Terminal size={16} /> Five exercises
          </button>
          <button
            className="study-secondary"
            onClick={() => p.go("Assessments")}
          >
            <ClipboardCheck size={16} /> Daily quiz
          </button>
        </div>
      </section>
    </div>
  );
}
function Practice(p: Props) {
  const [hints, reveal] = useState<Record<string, number>>({});
  const d = days[p.day - 1];
  return (
    <>
      <Heading
        title="Coding practice"
        desc="Work through five independent exercises in your Python editor."
      />
      <DaySelect {...p} />
      <div className="study-list">
        {d.exercises.map((task, i) => {
          const id = p.day + "-" + i,
            n = hints[id] || 0;
          const support = [
            "Write one small example input and the result you expect.",
            exerciseCue(p.day, i),
            "Trace the example one step at a time. Which assumption could fail? " +
              d.mistake,
          ];
          return (
            <section className="panel study-ex" key={id}>
              <div className="study-bar">
                <span className="study-kicker">
                  {pad(i + 1)} / {levels[i]}
                </span>
                <label className="study-check">
                  <input
                    type="checkbox"
                    checked={!!p.data.exercises[id]}
                    onChange={() =>
                      p.update({
                        exercises: {
                          ...p.data.exercises,
                          [id]: !p.data.exercises[id],
                        },
                        activity: active(p.data),
                      })
                    }
                  />{" "}
                  Completed
                </label>
              </div>
              <h3>{task}</h3>
              {support.slice(0, n).map((h) => (
                <p className="hint" key={h}>
                  <Lightbulb size={15} />
                  {h}
                </p>
              ))}
              {n < 3 && (
                <button
                  className="study-link"
                  onClick={() => reveal({ ...hints, [id]: n + 1 })}
                >
                  <Lightbulb size={15} /> Reveal hint {n + 1} of 3
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
function Sheets(p: Props) {
  const [query, setQuery] = useState(""),
    [only, setOnly] = useState(false);
  const filtered = days.filter(
    (d) =>
      (!only || p.data.bookmarks.includes(d.day)) &&
      [d.title, d.explanation, d.example, d.difference, d.mistake]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <Heading
        title="Cheat sheets"
        desc="Search topic notes, revisit syntax, and save the concepts you want to remember."
      />
      <div className="study-bar print-hide">
        <label className="study-search">
          <Search size={16} />
          <input
            value={query}
            aria-label="Search topics or syntax"
            placeholder="Search topics or syntax"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <button
          className="study-secondary"
          aria-pressed={only}
          onClick={() => setOnly(!only)}
        >
          <Bookmark size={15} />
          {only ? "Showing saved" : "Show saved"}
        </button>
        <button className="study-secondary" onClick={() => window.print()}>
          <Printer size={15} />
          Print
        </button>
      </div>
      <div className="study-list study-sheets">
        {filtered.map((d) => {
          const saved = p.data.bookmarks.includes(d.day);
          return (
            <section className="panel" key={d.day}>
              <div className="study-bar">
                <span className="study-kicker">Day {pad(d.day)}</span>
                <button
                  className="study-link print-hide"
                  aria-pressed={saved}
                  onClick={() =>
                    p.update({
                      bookmarks: saved
                        ? p.data.bookmarks.filter((n: number) => n !== d.day)
                        : [...p.data.bookmarks, d.day],
                    })
                  }
                >
                  <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
                  {saved ? "Saved" : "Save"}
                </button>
              </div>
              <details>
                <summary>
                  <strong>{d.title}</strong>
                  <ChevronDown size={16} />
                </summary>
                <Notes d={d} />
              </details>
              <div className="print-notes">
                <Notes d={d} />
              </div>
            </section>
          );
        })}
      </div>
      {!filtered.length && (
        <div className="panel">
          No matching topics. Try a different search or bookmark a concept.
        </div>
      )}
    </>
  );
}
const modes = [
  "Understand a concept",
  "Explain an error",
  "Plan an exercise",
  "Check my reasoning",
];
function Tutor(p: Props) {
  const d = days[p.day - 1],
    [mode, setMode] = useState(modes[0]),
    [doubt, setDoubt] = useState(""),
    [step, setStep] = useState(0),
    [copy, setCopy] = useState("");
  const diagnostic = /indexerror/i.test(doubt)
    ? "Which index was requested, and what was the collection length?"
    : /typeerror/i.test(doubt)
      ? "What types reached the failing operation, and what types does it accept?"
      : /nameerror/i.test(doubt)
        ? "Where was the missing name first defined, and is it visible in this scope?"
        : /valueerror/i.test(doubt)
          ? "Does the value have the right format for this conversion?"
          : "What exception type and line number appear at the end of the traceback?";
  const cue =
    mode === modes[0]
      ? [
          d.explanation,
          "What would happen if you changed one value in the example?",
          d.difference,
        ]
      : mode === modes[1]
        ? [
            diagnostic,
            "What is the smallest input that reproduces the failure?",
            d.mistake,
          ]
        : mode === modes[2]
          ? [
              "Describe the inputs and expected output in a single sentence.",
              "Which operation from this lesson transforms the input?",
              "Which boundary case would reveal an incorrect assumption?",
            ]
          : [
              "State your prediction before running the example.",
              "Record each intermediate value. At which step do your prediction and trace first differ?",
              d.reason,
            ];
  const prompt =
    "Act as a Socratic Python tutor for a beginner. I am studying " +
    d.title +
    ". My learning objective is: " +
    d.objective +
    " My question: " +
    (doubt.trim() || mode) +
    ". Ask one guiding question at a time. Explain relevant concepts or traceback details. Wait for my reasoning before giving another hint. Do not supply a complete exercise solution or project code.";
  return (
    <>
      <Heading
        title="Learning tutor"
        desc="Use curated, offline guidance or take a tailored tutor prompt to ChatGPT."
      />
      <DaySelect {...p} />
      <section className="panel study-tutor">
        <div className="study-kicker">
          <Lightbulb size={15} /> Curated guidance
        </div>
        <h2>What are you working through?</h2>
        <div className="study-actions">
          {modes.map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              className="study-secondary"
              onClick={() => {
                setMode(m);
                setStep(0);
                setCopy("");
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <label className="study-label">
          Your question or error
          <textarea
            value={doubt}
            onChange={(e) => {
              setDoubt(e.target.value);
              setStep(0);
              setCopy("");
            }}
            placeholder="What did you expect, and what happened?"
          />
        </label>
        {cue.slice(0, step).map((s, i) => (
          <p key={i} className="hint">
            <Lightbulb size={16} />
            {s}
          </p>
        ))}
        {step < 3 && (
          <button className="btn" onClick={() => setStep(step + 1)}>
            {step ? "Next guiding question" : "Get guidance"}
            <ArrowRight size={15} />
          </button>
        )}
      </section>
      <section className="panel study-tutor">
        <h2>ChatGPT tutor prompt</h2>
        <p>{prompt}</p>
        <button
          className="study-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              setCopy("Prompt copied.");
            } catch {
              setCopy("Select the prompt text above and copy it manually.");
            }
          }}
        >
          <Copy size={15} />
          Copy prompt
        </button>
        <span role="status">{copy}</span>
      </section>
    </>
  );
}
function Assessments(p: Props) {
  const [mode, setMode] = useState("Daily"),
    [answers, setAnswers] = useState<Record<number, string>>({}),
    [result, setResult] = useState(false);
  const scope =
    mode === "Daily"
      ? [p.day]
      : mode === "Final"
        ? days.map((d) => d.day)
        : Array.from(
            { length: 7 },
            (_, i) => (Number(mode.slice(-1)) - 1) * 7 + i + 1,
          );
  const qs = scope.flatMap((n) =>
    mode === "Daily" ? questionsFor(n) : [questionsFor(n)[(n - 1) % 3]],
  );
  const correct = qs.filter((q, i) => q.answer === answers[i]).length;
  function reset() {
    setAnswers({});
    setResult(false);
  }
  function submit() {
    if (result || qs.some((_, i) => !answers[i])) return;
    const entry = {
      day: p.day,
      label: mode === "Daily" ? "Day " + p.day : mode,
      score: Math.round((correct / qs.length) * 100),
      date: new Date().toISOString(),
      details: qs.map((q, i) => ({
        day: q.day,
        correct: q.answer === answers[i],
      })),
    };
    p.update({ scores: [...p.data.scores, entry], activity: active(p.data) });
    setResult(true);
  }
  return (
    <>
      <Heading
        title="Assessments"
        desc="Check your understanding, predict output and diagnose Python errors."
      />
      <div className="study-bar">
        <label className="study-select">
          Assessment
          <select
            aria-label="Assessment"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              reset();
            }}
          >
            {["Daily", "Week 1", "Week 2", "Week 3", "Week 4", "Final"].map(
              (m) => (
                <option key={m}>{m}</option>
              ),
            )}
          </select>
        </label>
        {mode === "Daily" && (
          <DaySelect
            day={p.day}
            setDay={(n) => {
              p.setDay(n);
              reset();
            }}
          />
        )}
      </div>
      <div className="study-list">
        {qs.map((q, i) => (
          <fieldset key={mode + q.day + q.kind} className="panel study-quiz">
            <legend>
              {pad(i + 1)} · {q.kind}
            </legend>
            {q.kind === "Predict the output" ? (
              <pre>{q.prompt}</pre>
            ) : (
              <h3>{q.prompt}</h3>
            )}
            {q.options.map((o) => (
              <label
                key={o}
                className={
                  "study-choice " + (result && o === q.answer ? "right" : "")
                }
              >
                <input
                  type="radio"
                  name={"question-" + i}
                  disabled={result}
                  checked={answers[i] === o}
                  onChange={() => setAnswers({ ...answers, [i]: o })}
                />
                {o}
              </label>
            ))}
            {result && (
              <p className="hint">
                {answers[i] === q.answer
                  ? "Correct. "
                  : "Correct answer: " + q.answer + ". "}
                {q.reason}
              </p>
            )}
          </fieldset>
        ))}
      </div>
      <div className="study-actions">
        {result ? (
          <>
            <strong role="status">
              {correct} of {qs.length} correct
            </strong>
            <button className="btn" onClick={reset}>
              Try again
            </button>
          </>
        ) : (
          <button
            className="btn"
            disabled={qs.some((_, i) => !answers[i])}
            onClick={submit}
          >
            <ListChecks size={16} />
            Score assessment
          </button>
        )}
      </div>
      <section className="panel">
        <h2>Score history</h2>
        {!p.data.scores.length ? (
          <p>Your submitted results will appear here.</p>
        ) : (
          [...p.data.scores].reverse().map((s, i) => (
            <p className="study-history" key={i}>
              <strong>{s.label || "Day " + s.day}</strong>
              <span>{new Date(s.date).toLocaleDateString()}</span>
              <b>{s.score}%</b>
            </p>
          ))
        )}
      </section>
    </>
  );
}
export default function Study(p: Props) {
  const screens: Record<string, (props: Props) => React.ReactElement> = {
    Curriculum: Curriculum,
    Practice: Practice,
    "Cheat sheets": Sheets,
    Tutor: Tutor,
    Assessments: Assessments,
    "Lesson content": LessonContent,
  };
  const Screen = screens[p.page] || LessonContent;
  return (
    <div className="study">
      <Screen {...p} />
    </div>
  );
}
