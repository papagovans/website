/* The admin home screen, shaped like WordPress's: quick actions, an "At a
   glance" count, and what was edited last. Sits above Payload's own grid of
   sections (payload.config.ts, admin.components.beforeDashboard). A server
   component: Payload hands it the signed-in user and the Local API. */
import type { Payload } from "payload";

type Props = { payload: Payload; user?: { name?: string | null; role?: string | null } | null };
type Col = "pages" | "posts" | "builds" | "team";

const COLS: { slug: Col; label: string; one: string; title: "title" | "name" }[] = [
  { slug: "pages", label: "Pages", one: "Page", title: "title" },
  { slug: "posts", label: "Blog Posts", one: "Post", title: "title" },
  { slug: "builds", label: "Recent Builds", one: "Build", title: "title" },
  { slug: "team", label: "Team", one: "Team member", title: "name" },
];

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(m, 1)} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} hr ago`;
  const d = Math.round(m / 1440);
  return d < 30 ? `${d} day${d === 1 ? "" : "s"} ago` : new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const CSS = `
.pv-dash{margin:0 0 calc(var(--base)*2);display:grid;gap:calc(var(--base)*1);grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.pv-dash h1{grid-column:1/-1;margin:0;font-size:1.6rem}
.pv-dash .pv-box{background:var(--theme-elevation-50);border:1px solid var(--theme-elevation-150);border-radius:var(--style-radius-m,6px);padding:calc(var(--base)*1)}
.pv-dash h2{margin:0 0 calc(var(--base)*.75);font-size:1rem}
.pv-dash ul{list-style:none;margin:0;padding:0}
.pv-dash li{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--theme-elevation-100)}
.pv-dash li:first-child{border-top:0}
.pv-dash a{color:var(--theme-text);text-decoration:none}
.pv-dash a:hover{text-decoration:underline}
.pv-dash .pv-muted{color:var(--theme-elevation-500);white-space:nowrap;font-size:.85em}
.pv-dash .pv-actions{display:flex;flex-wrap:wrap;gap:8px}
.pv-dash .pv-actions a{border:1px solid var(--theme-elevation-250);border-radius:999px;padding:6px 14px;background:var(--theme-elevation-0)}
.pv-dash .pv-actions a:hover{text-decoration:none;border-color:var(--theme-elevation-800)}
.pv-dash .pv-big{font-size:1.4rem;font-weight:600;margin-right:6px}
`;

export async function Dashboard({ payload, user }: Props) {
  const viewer = user?.role === "viewer";
  const [counts, recent, home] = await Promise.all([
    Promise.all(COLS.map((c) => payload.count({ collection: c.slug }).then((r) => r.totalDocs))),
    Promise.all(
      COLS.map((c) =>
        payload
          .find({ collection: c.slug, sort: "-updatedAt", limit: 6, depth: 0, pagination: false, select: { [c.title]: true, updatedAt: true } })
          .then((r) => r.docs.map((d) => ({ col: c, id: d.id, title: String((d as unknown as Record<string, unknown>)[c.title] ?? "Untitled"), at: String(d.updatedAt) }))),
      ),
    ).then((all) => all.flat().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10)),
    payload.find({ collection: "pages", where: { slug: { equals: "home" } }, limit: 1, depth: 0, select: { slug: true } }).then((r) => r.docs[0]),
  ]);

  const actions: [string, string][] = [
    ...(home ? [["Edit the home page", `/admin/collections/pages/${home.id}`] as [string, string]] : []),
    ...(viewer
      ? []
      : ([
          ["Write a blog post", "/admin/collections/posts/create"],
          ["Add a build", "/admin/collections/builds/create"],
          ["Add a team member", "/admin/collections/team/create"],
          ["Upload photos", "/admin/collections/media/create"],
        ] as [string, string][])),
    ["Menus", "/admin/globals/menus"],
    ["Phone, email & address", "/admin/globals/site-settings"],
  ];

  return (
    <section className="pv-dash">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <h1>Welcome{user?.name ? `, ${user.name.split(" ")[0]}` : ""}</h1>

      <div className="pv-box" style={{ gridColumn: "1 / -1" }}>
        <h2>{viewer ? "Jump to" : "Quick actions"}</h2>
        <div className="pv-actions">
          {actions.map(([label, href]) => (
            <a key={href} href={href}>{label}</a>
          ))}
          <a href="/" target="_blank" rel="noopener">View the site &#8599;</a>
        </div>
        {viewer && <p className="pv-muted" style={{ margin: "12px 0 0" }}>You have view-only access: you can open everything, and nothing you do changes the site.</p>}
      </div>

      <div className="pv-box">
        <h2>At a glance</h2>
        <ul>
          {COLS.map((c, i) => (
            <li key={c.slug}>
              <a href={`/admin/collections/${c.slug}`}><span className="pv-big">{counts[i]}</span>{c.label}</a>
            </li>
          ))}
        </ul>
      </div>

      <div className="pv-box">
        <h2>Recently edited</h2>
        <ul>
          {recent.map((r) => (
            <li key={`${r.col.slug}-${r.id}`}>
              <a href={`/admin/collections/${r.col.slug}/${r.id}`}>{r.title} <span className="pv-muted">· {r.col.one}</span></a>
              <span className="pv-muted">{ago(r.at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
