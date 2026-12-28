"use client";
/*
 * HubSpot's own form, embedded the way papagovans.com embedded it: whatever
 * is changed in HubSpot (fields, options, follow-up) shows here with no
 * deploy. Owner, 2026-10-01: "2026 New Contact Form - All Purpose" is the
 * one form for sales enquiries, replacing the old quiz and the site's own
 * contact form; "2026 - Service Request" is the one for service.
 *
 * A submission still tells GTM a lead happened (generate_lead), the same
 * event the site's own form sent, so nothing downstream has to change.
 */
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { leadUser, trackLead, trackQualifiedLead } from "./Tracking";
import { ADVISOR_CALENDARS, CALENDAR_URL, QUIZ_FORM_ID, QUIZ_VANS, ROTATION } from "@/lib/site";
export { QUIZ_FORM_ID };

export const SALES_FORM_ID = "47d8947c-38d0-4d29-82a0-a37d2873d63f"; // 2026 New Contact Form - All Purpose
export const SERVICE_FORM_ID = "c2d5806e-8f73-4932-a720-f10ac6dbc66a"; // 2026 - Service Request
export const NEWSLETTER_FORM_ID = "b401718b-4c7c-4c5a-8bd7-8eaa0c46baca"; // footer signup, owner 2026-10-01
const PORTAL = "43782575";

type HsForm = { getFormId?: () => string; getFormFieldValues?: () => Promise<{ name: string; value: unknown }[]> };
type Values = { name: string; value: unknown }[];
const answer = (v: Values, prop: string) => String(v.find((f) => f.name.endsWith("/" + prop))?.value ?? "");
/* Owner 2026-10-22: a Qualified Lead for Meta to optimize on, never shown to
   the buyer. Budget answered (every option is $140K+ now) and not paying
   with a full RV loan; unreadable answers do not qualify. Same rule as
   papagovans-web AdLanding.astro. */
const isQualified = (v: Values) => {
  const budget = answer(v, "budget_including_the_van"), pay = answer(v, "payment_plan");
  return !!budget && budget !== "Under $140K" && !!pay && !/RV loan/i.test(pay);
};

/* Owner 2026-12-03: "Do you want to be contacted by our Client Advisor?" is
   the filter, stored in van_journey_stage on the sales form and the quiz. The
   2024 quiz's version of it closed 3.7% of the Yes answers and 0.7% of the No.
   Only a Yes is a QualifiedLead. A form that does not
   ask it yet counts as a Yes, so nothing changes until HubSpot adds it. */
const wantsCall = (v: Values) => {
  const stage = answer(v, "van_journey_stage");
  return !stage || stage === "ready_to_talk";
};

/* Owner 2026-12-23: the calendar must not ask again for what the form just
   took. HubSpot's booking page reads these three from its own address. */
const bookingDetails = (v: Values) =>
  [["firstName", "firstname"], ["lastName", "lastname"], ["email", "email"]]
    .map(([param, prop]) => [param, answer(v, prop).trim()])
    .filter(([, value]) => value)
    .map(([param, value]) => `&${param}=${encodeURIComponent(value)}`)
    .join("");

/* A coin flip, kept for the visit so a second form gets the same advisor. */
const pickAdvisor = () => {
  const flip = ROTATION[Math.floor(Math.random() * ROTATION.length)];
  try {
    const kept = sessionStorage.getItem("assigned_advisor");
    if (kept && ROTATION.includes(kept)) return kept;
    sessionStorage.setItem("assigned_advisor", flip);
  } catch { /* storage blocked: the flip still counts for this form */ }
  return flip;
};

/* Someone HubSpot already knows sees their own advisor, or Jeremy with an open
   deal (app/(frontend)/api/advisor). No answer in 3 seconds keeps the pick. */
const findAdvisor = (email: string, pick: string): Promise<string> =>
  fetch("/api/advisor/", { method: "POST", body: JSON.stringify({ email, pick }), signal: AbortSignal.timeout(3000) })
    .then((r) => r.json()).then((r) => String(r.advisor ?? pick)).catch(() => pick);

/* Owner 2026-11-03: the sales forms open with "Where are you in your van
   journey?". Early, or ready but not driving within a year, is research.
   Owner 2026-12-23: everyone who finishes the sales form or the quiz gets
   the calendar; research on the sales form also gets the answers, under it. */
const isResearch = (v: Values) => {
  const stage = answer(v, "van_journey_stage");
  return !!stage && (stage === "early_questions" || !/^(Within 6 months|6 to 12 months)$/.test(answer(v, "build_timeline")));
};
const topicsOf = (v: Values) => {
  const t = v.find((f) => f.name.endsWith("/research_topics"))?.value;
  return (Array.isArray(t) ? t : String(t ?? "").split(/[;,]/)).map(String).filter(Boolean);
};
/* Topic values are research_topics' internal values; the topics they ticked come first. */
const ANSWERS: [topic: string, question: string, href: string][] = [
  ["cost", "What does a Papago build cost?", "/van-conversion-build-tiers/"],
  ["build_time", "How long does a build take?", "/our-process/"],
  ["floor_plan", "Which build fits me?", "/which-build-fits-you/"],
  ["financing", "Can I finance a build?", "/financing/"],
  ["see_a_van", "What do finished builds look like?", "/van-life-build-gallery/"],
  ["other", "Everything else people ask", "/faq/"],
];

/* The quiz's match: the dearest tier whose price, van included, fits under
   the top of the budget they picked. Tiers come in cheapest first, and each
   range since 2026-10-20 tops out just over one tier ($144K / $162K / $184K / $202K).
   ponytail: budget only, on the Sprinter allowance; add travel style or
   must-haves when the shop says which tier each one points to. */
const BUDGET_TOP: Record<string, number> = { "$140K - $160K": 160000, "$160K - $180K": 180000, "$180K - $200K": 200000, "$200K+": Infinity };
export type QuizTier = { path: string; name: string; tagline: string; total: number };
export const matchTier = (tiers: QuizTier[], budget: unknown) => tiers.filter((t) => t.total <= (BUDGET_TOP[String(budget)] ?? 0)).pop() ?? tiers[0];

/* card: "navy" for a form styled with white text, "light" for dark text, "none" to sit on the page as-is. */
export function HubSpotForm({ formId = SALES_FORM_ID, name = "contact_conversion", card = "navy", tiers = [] }: { formId?: string; name?: string; card?: "navy" | "light" | "none"; tiers?: QuizTier[] }) {
  const [done, setDone] = useState(false);
  const [details, setDetails] = useState("");
  const [advisor, setAdvisor] = useState("");
  const [match, setMatch] = useState<QuizTier>();
  const [research, setResearch] = useState<string[]>();
  useEffect(() => {
    /* The current embed announces a submission with a window event; older
       ones post a message. Either one counts once, and only for this form:
       a page can carry two (Contact Us has sales and service). */
    let sent = false;
    const lead = (e?: Event) => {
      const forms = (window as unknown as { HubSpotFormsV4?: { getFormFromEvent?: (e: Event) => HsForm } }).HubSpotFormsV4;
      const form = e ? forms?.getFormFromEvent?.(e) : undefined;
      const id = e ? form?.getFormId?.() : formId;
      if (id ? id !== formId : document.querySelectorAll(".hs-form-frame").length > 1) return;
      if (sent) return;
      sent = true;
      /* The lead is reported with what they typed when the form can say; a
         failed read still reports it, just without the matching data. */
      const values: Promise<Values> = form?.getFormFieldValues?.() ?? Promise.resolve([]);
      values.catch(() => []).then((v) => {
        trackLead(name, leadUser(v));
        if (formId !== SALES_FORM_ID && formId !== QUIZ_FORM_ID) return;
        if (isQualified(v) && wantsCall(v)) trackQualifiedLead(name);
        if (formId === SALES_FORM_ID && isResearch(v)) setResearch(topicsOf(v));
        if (formId === QUIZ_FORM_ID && tiers.length) setMatch(matchTier(tiers, answer(v, "budget_including_the_van")));
        setDetails(bookingDetails(v));
        /* Read back from what was submitted, not from the pick: if HubSpot did
           not get it, the shared calendar shows and its workflow rotates. */
        findAdvisor(answer(v, "email"), answer(v, "assigned_advisor")).then((a) => {
          setAdvisor(a);
          setDone(true);
        });
      });
    };
    /* An answer picked on the home page arrives as ?van=; tick it once the form is up. */
    const ready = (e: Event) => {
      const form = (window as unknown as { HubSpotFormsV4?: { getFormFromEvent?: (e: Event) => HsForm & { setFieldValue?: (name: string, value: string) => void } } }).HubSpotFormsV4?.getFormFromEvent?.(e);
      const van = QUIZ_VANS.find(([key]) => key === new URLSearchParams(location.search).get("van"));
      if ((formId === SALES_FORM_ID || formId === QUIZ_FORM_ID) && form?.getFormId?.() === formId) form.setFieldValue?.("0-1/assigned_advisor", pickAdvisor());
      if (formId === QUIZ_FORM_ID && form?.getFormId?.() === QUIZ_FORM_ID && van) form.setFieldValue?.("0-1/van_options", van[2]);
    };
    window.addEventListener("hs-form-event:on-ready", ready);
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "hsFormCallback" && e.data?.eventName === "onFormSubmitted" && e.data?.id === formId) lead();
    };
    window.addEventListener("hs-form-event:on-submission:success", lead);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("hs-form-event:on-submission:success", lead);
      window.removeEventListener("hs-form-event:on-ready", ready);
      window.removeEventListener("message", onMessage);
    };
  }, [formId, name, tiers]);

  return (
    <>
      <Script src={`https://js.hsforms.net/forms/embed/${PORTAL}.js`} strategy="afterInteractive" />
      {/* HubSpot sizes .hs-form-frame to its form, so padding lives on the wrapper, not on it. */}
      <div className={card === "none" ? "hubspot-bare" : card === "light" ? "hubspot-form is-light" : "hubspot-form"}>
        <div className="hs-form-frame" data-region="na1" data-form-id={formId} data-portal-id={PORTAL} />
      </div>
      {match && <QuizMatch t={match} />}
      {done && <BookJeremy scroll={!match} details={details} advisor={advisor} />}
      {research && <Answers topics={research} />}
    </>
  );
}

function QuizMatch({ t }: { t: QuizTier }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), []);
  return (
    <div className="quiz-match" ref={box}>
      <p className="quiz-match-kicker">Your build match</p>
      <h3>{t.name}</h3>
      {t.tagline && <p className="quiz-match-tagline">{t.tagline}</p>}
      <p>Starts at <strong>${t.total.toLocaleString("en-US")}</strong>, van included.</p>
      <div className="quiz-match-ctas">
        <a href={t.path} className="btn btn-gold">See the {t.name} <span className="arw">&#8853;</span></a>
        <a href="/van-conversion-build-tiers/" className="btn btn-outline">Compare All Tiers</a>
      </div>
    </div>
  );
}

function Answers({ topics }: { topics: string[] }) {
  const list = [...ANSWERS].sort((a, b) => Number(topics.includes(b[0])) - Number(topics.includes(a[0])));
  return (
    <div className="book-jeremy answers">
      <h3>Here are the answers most people want first.</h3>
      <ul>{list.map(([t, q, href]) => <li key={t}><a href={href}>{q} <span className="arw">&#8853;</span></a></li>)}</ul>
    </div>
  );
}

/* HubSpot's meetings embed. Its script scans for the container when it loads,
   so it is added after the container renders. details is the
   name and email from the form, on the iframe's address only, never the page's. */
export function BookJeremy({ scroll = true, details = "", advisor = "" }: { scroll?: boolean; details?: string; advisor?: string }) {
  const own = ADVISOR_CALENDARS[advisor];
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroll) box.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const s = document.createElement("script");
    s.src = "https://static.hsappstatic.net/MeetingsEmbed/ex/MeetingsEmbedCode.js";
    document.body.appendChild(s);
    return () => s.remove();
  }, [scroll]);
  return (
    <div className="book-jeremy" ref={box}>
      <h3>{advisor === "jeremy" ? "Pick a time with Jeremy, our Director of Client Experience." : "Pick a time with our Client Advisor."}</h3>
      <div className="meetings-iframe-container" data-src={`${own ?? CALENDAR_URL}?embed=true${details}`} />
      {own && advisor !== "jeremy" && <p className="book-jeremy-note">Nothing that works? <a href={CALENDAR_URL} target="_blank" rel="noopener">See more times</a></p>}
      <p className="book-jeremy-note">If something comes up, you can reschedule from your confirmation email.</p>
    </div>
  );
}
