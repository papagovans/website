"use client";
import { useState } from "react";
import s from "./beds.module.css";

/* Names from Jesse, 2026-12-11: mountains and trails, each tied to its
   layout. The bed name is also the model name anywhere one is required. */
const LAYOUTS = [
  {
    name: "The Pyrenees",
    was: "East-West",
    img: "/beds/layout-1.webp",
    why: "The range that runs coast to coast, east to west.",
    line: "A fixed bed that sleeps across the van.",
    body: "The mattress runs side to side, and the window flares on both walls buy back the length a tall sleeper needs. That leaves the most floor in the rest of the van, with a full garage underneath.",
  },
  {
    name: "The Andes",
    was: "North-South",
    img: "/beds/layout-2.webp",
    why: "The longest mountain range on earth, running north to south.",
    line: "A fixed bed that runs front to back.",
    body: "No flares needed, so you sleep the long way and climb out at the foot instead of over your partner. Three flip-up lids across the end open straight into the storage below.",
  },
  {
    name: "The Basecamp",
    was: "Convertible dinette",
    img: "/beds/layout-3.webp",
    why: "Where climbers gather to eat, hang out, and sleep.",
    line: "Face-to-face seats by day, a bed by night.",
    body: "Two full benches and a pedestal table seat four for dinner or a rainy work day. Drop the table, slide the cushions, and it becomes the bed. A pull-out tray sits under the bench.",
  },
  {
    name: "The Kaibab",
    was: "Fixed bed + dinette",
    img: "/beds/layout-4.webp",
    why: "The Grand Canyon trail that runs rim to rim.",
    line: "A bed on one side, a table on the other.",
    body: "The Pyrenees bed paired with a compact two-seat dinette beside it. Nobody has to break down the bed to eat breakfast, and nobody has to clear the table to go to sleep.",
  },
  {
    name: "The Everest",
    was: "Lift bed",
    img: "/beds/layout-5.webp",
    why: "The highest mountain in the world.",
    line: "The bed rides up to the ceiling.",
    body: "Raise the bed on its rails and a full dinette appears underneath. Lower it at night. One footprint does both jobs, which frees the rest of the van for everything else.",
  },
];

type Answer = { approved: boolean; ideas: string };

export function BedsForm() {
  const [reviewer, setReviewer] = useState("");
  const [answers, setAnswers] = useState<Answer[]>(LAYOUTS.map(() => ({ approved: false, ideas: "" })));
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const set = (i: number, a: Partial<Answer>) => setAnswers((all) => all.map((x, j) => (j === i ? { ...x, ...a } : x)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await Promise.all(
        LAYOUTS.map((l, i) =>
          fetch("/api/bed-reviews/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reviewer: reviewer.trim(), layout: `${l.name} (${l.was})`, ...answers[i] }),
          }),
        ),
      );
      setState(res.every((r) => r.ok) ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent")
    return (
      <main className={s.page}>
        <div className={`wrap ${s.done}`}>
          <h1>Thanks, {reviewer.split(" ")[0]}.</h1>
          <p>Your answers are in. Jerry will follow up if anything needs a conversation.</p>
        </div>
      </main>
    );

  return (
    <main className={s.page}>
      <form className="wrap" onSubmit={submit}>
        <header className={s.head}>
          <p className={s.kicker}>Internal review · Not for public sharing</p>
          <h1>Five beds. Five mountains.</h1>
          <p className={s.lede}>
            The designs are locked. These are Jesse&rsquo;s proposed names: mountains and trails, each one tied to how
            the bed works. The bed name is the only name in the builder, and it doubles as the model name anywhere one
            is required. Look at each, then tell us one of two things.
          </p>
          <ol className={s.how}>
            <li><strong>Approved as is.</strong> Tick the box if the name works for you.</li>
            <li><strong>Here are my ideas.</strong> If it doesn&rsquo;t, give us a better name or tell us what&rsquo;s wrong with this one. Leave it blank if you have nothing.</li>
            <li><strong>Hit Send</strong> at the bottom once. It sends all five at the same time.</li>
          </ol>
          <label className={s.name}>
            Your name
            <input required maxLength={120} value={reviewer} onChange={(e) => setReviewer(e.target.value)} autoComplete="name" />
          </label>
        </header>

        {LAYOUTS.map((l, i) => (
          <section key={l.name} className={s.card}>
            <div className={s.shot}>
              <img src={l.img} alt={`${l.name} layout render`} loading={i ? "lazy" : "eager"} />
            </div>
            <div className={s.copy}>
              <p className={s.num}>{String(i + 1).padStart(2, "0")} · formerly &ldquo;{l.was}&rdquo;</p>
              <h2>{l.name}</h2>
              <p className={s.why}>Named for {l.why.charAt(0).toLowerCase() + l.why.slice(1)}</p>
              <p className={s.line}>{l.line}</p>
              <p>{l.body}</p>
              <label className={s.check}>
                <input type="checkbox" checked={answers[i].approved} onChange={(e) => set(i, { approved: e.target.checked })} />
                Name approved as is
              </label>
              <label className={s.ideas}>
                Here are my name ideas
                <textarea rows={4} maxLength={5000} value={answers[i].ideas} onChange={(e) => set(i, { ideas: e.target.value })} placeholder="Your name idea, or why this one misses." />
              </label>
            </div>
          </section>
        ))}

        <div className={s.send}>
          {state === "error" && <p className={s.err}>That did not go through. Try again, or text Jerry your notes.</p>}
          <button className="btn btn-gold" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send my review"}</button>
        </div>
      </form>
    </main>
  );
}
