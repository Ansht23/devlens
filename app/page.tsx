"use client";
import { useState, useEffect, useRef } from "react";
import {
  GitFork,
  Star,
  GitPullRequest,
  GitCommitHorizontal,
  ArrowUpRight,
  Search,
  Bookmark,
  RefreshCw,
  Share2,
  FileDown,
  Check,
  ChevronRight,
  CircleDot,
  Printer,
  Code2,
  ArrowLeftRight,
  ExternalLink,
  Activity,
} from "lucide-react";
import type { Snapshot } from "../lib/github";
import { compareLanguages } from "../lib/compare";
const presets = [
  "vercel/next.js",
  "react/react",
  "vuejs/core",
  "Ansht23/maison",
  "Ansht23/MyPortfolio",
];
const tabs = [
  "Overview",
  "Compare",
  "Report",
  "Commits",
  "Pull requests",
  "README",
];
const colors = [
  "#b8ee76",
  "#a593ff",
  "#58cdd1",
  "#ffaf75",
  "#ff7796",
  "#719cff",
  "#e9ce72",
];
type Result = { data: Snapshot; source: string; warning?: string };
type Profile = {
  name: string;
  stars: number;
  description: string;
  language: string;
};
const fmt = (n: number) => n.toLocaleString("en-US");
const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
function languages(d: Snapshot) {
  const entries = Object.entries(d.languages).sort((a, b) => b[1] - a[1]),
    sum = entries.reduce((n, x) => n + x[1], 0);
  if (entries.length > 7)
    entries.splice(6, entries.length - 6, [
      "Other",
      entries.slice(6).reduce((n, x) => n + x[1], 0),
    ]);
  return entries.map(([name, n], i) => ({
    name,
    pct: (100 * n) / sum,
    color: colors[i],
  }));
}
function summary(d: Snapshot) {
  const top = languages(d)[0],
    authors = new Set(
      d.commits.map((c) => c.author).filter((a) => a !== "Unlinked"),
    ).size;
  return (
    (top
      ? top.name +
        " accounts for " +
        top.pct.toFixed(1) +
        "% of measured code bytes. "
      : "No language breakdown is available. ") +
    d.commits.length +
    " recent commits on " +
    d.branch +
    " include " +
    authors +
    " linked authors. " +
    d.pulls.filter((p) => p.state === "merged").length +
    " of the " +
    d.pulls.length +
    " most recently updated pull requests were merged."
  );
}
function Chart({ d }: { d: Snapshot }) {
  const [hover, point] = useState(-1);
  const days = Array.from({ length: 7 }, (_, i) => ({
    n: 0,
    label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i],
  }));
  d.commits.forEach((c) => days[(new Date(c.at).getUTCDay() + 6) % 7].n++);
  const max = Math.max(...days.map((x) => x.n), 1);
  return (
    <article>
      <div className="line">
        <h2>Commit rhythm</h2>
        <small>{d.branch} · UTC</small>
      </div>
      <p>
        {hover < 0
          ? "Last " + d.commits.length + " commits by weekday"
          : days[hover].label + " · " + days[hover].n + " commits"}
      </p>
      <div className="chart">
        {days.map(({ n, label }, i) => (
          <button
            key={label}
            onFocus={() => point(i)}
            onBlur={() => point(-1)}
            onMouseEnter={() => point(i)}
            onMouseLeave={() => point(-1)}
            onClick={() => point(i)}
          >
            <span>{n}</span>
            <i
              className={n === max ? "peak" : ""}
              style={{ height: Math.max(2, (135 * n) / max) }}
            />
            {label}
          </button>
        ))}
      </div>
    </article>
  );
}
function Languages({ d }: { d: Snapshot }) {
  const list = languages(d);
  let angle = 0;
  const bg = list
    .map((x) => {
      const a = angle;
      angle += x.pct;
      return x.color + " " + a + "% " + angle + "%";
    })
    .join(",");
  return (
    <article>
      <h2>Languages</h2>
      <p>Share of code by bytes</p>
      <div className="lang">
        <div
          className="ring"
          style={{ background: bg ? "conic-gradient(" + bg + ")" : "#444" }}
        >
          <div>
            <b>{Object.keys(d.languages).length}</b>languages
          </div>
        </div>
        <div>
          {list.map((x) => (
            <div className="line" key={x.name}>
              <i style={{ background: x.color }} />
              {x.name}
              <span>{x.pct.toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
function Heat({ d }: { d: Snapshot }) {
  const [active, selectDay] = useState(90);
  const count = new Map<string, number>();
  d.commits.forEach((c) => {
    const k = c.at.slice(0, 10);
    count.set(k, (count.get(k) || 0) + 1);
  });
  const last = Date.parse(d.at);
  const dates = Array.from({ length: 91 }, (_, i) =>
    new Date(last - (90 - i) * 86400000).toISOString().slice(0, 10),
  );
  return (
    <article>
      <h2>Activity map</h2>
      <p>
        Sampled commits in the last 13 weeks · {date(dates[0])} – {date(d.at)}
      </p>
      <div className="heat">
        {dates.map((k, i) => {
          const n = count.get(k) || 0;
          return (
            <button
              type="button"
              aria-label={k + " · " + n + " sampled commits"}
              aria-pressed={active === i}
              tabIndex={active === i ? 0 : -1}
              onFocus={() => selectDay(i)}
              onClick={() => selectDay(i)}
              onMouseEnter={(e) => {
                if (
                  !e.currentTarget.parentElement?.contains(
                    document.activeElement,
                  )
                )
                  selectDay(i);
              }}
              onKeyDown={(e) => {
                const delta = (
                  {
                    ArrowUp: -1,
                    ArrowDown: 1,
                    ArrowRight: 7,
                    ArrowLeft: -7,
                  } as Record<string, number>
                )[e.key];
                if (!delta) return;
                e.preventDefault();
                const j = Math.min(90, Math.max(0, i + delta));
                (
                  e.currentTarget.parentElement?.children[
                    j
                  ] as HTMLButtonElement
                )?.focus();
              }}
              title={k + " · " + n + " commits"}
              key={k}
              style={{
                background: n
                  ? "rgba(183,239,115," + Math.min(1, 0.23 + 0.16 * n) + ")"
                  : "",
              }}
            />
          );
        })}
      </div>
      <output className="dayCount">
        {dates[active]} · {count.get(dates[active]) || 0} sampled commits
      </output>
      <input
        type="range"
        aria-label="Inspect activity by day"
        min="0"
        max="90"
        value={active}
        onChange={(e) => selectDay(Number(e.target.value))}
      />
      <p>
        Oldest to newest, top to bottom in each column. Only the latest 100
        commits are sampled.
      </p>
    </article>
  );
}
function Feed({
  d,
  pulls = false,
  short = false,
}: {
  d: Snapshot;
  pulls?: boolean;
  short?: boolean;
}) {
  const [q, search] = useState(""),
    [status, filter] = useState("All");
  const entries = pulls
    ? d.pulls.map((p) => ({ ...p, key: "#" + p.number }))
    : d.commits.map((c) => ({ ...c, key: c.sha.slice(0, 7), state: "" }));
  const rows = entries
    .filter(
      (r) =>
        (status === "All" || r.state === status) &&
        (r.title + " " + r.author + " " + r.key)
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .slice(0, short ? 5 : 100);
  return (
    <article>
      <div className="line">
        <h2>{pulls ? "Pull requests" : "Recent commits"}</h2>
        <small>{entries.length} sampled</small>
      </div>
      {!short && (
        <div className="filters">
          <input
            type="search"
            placeholder="Filter by author, title or ID"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {pulls && (
            <select
              aria-label="Pull request status"
              value={status}
              onChange={(e) => filter(e.target.value)}
            >
              {["All", "open", "merged", "closed"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          )}
        </div>
      )}
      {rows.map((r) => (
        <a
          key={r.key}
          target="_blank"
          rel="noreferrer"
          className="entry"
          href={r.url}
        >
          {pulls ? <GitPullRequest /> : <GitCommitHorizontal />}
          <div>
            {r.title}
            <small>
              {r.author} · {date(r.at)} {r.state && " · " + r.state}
            </small>
          </div>
          <code>{r.key}</code>
          <ArrowUpRight />
        </a>
      ))}
      {!rows.length && (
        <p>No matching {pulls ? "pull requests" : "commits"} in this sample.</p>
      )}
    </article>
  );
}
function Readme({ d }: { d: Snapshot }) {
  const checks = Object.entries(d.readme.checks);
  return (
    <div className="duo">
      <article>
        <h2>README checklist</h2>
        <p>
          {checks.filter((c) => c[1]).length} / {checks.length} signals found ·{" "}
          {d.readme.words} words
        </p>
        {checks.map(([k, v]) => (
          <div className="entry" key={k}>
            {v ? <Check /> : <CircleDot />}
            {k}
            <small>{v ? "Detected" : "Review"}</small>
          </div>
        ))}
        <p>
          These checks look for keywords and Markdown patterns. Review the file
          before deciding what’s missing.
        </p>
      </article>
      <article>
        <h2>Section outline</h2>
        {d.readme.sections.map((s, i) => (
          <p key={i}>{s}</p>
        ))}
        {!d.readme.sections.length && <p>No Markdown headings detected.</p>}
        <a className="button" href={"https://github.com/" + d.name + "#readme"}>
          Open on GitHub <ExternalLink />
        </a>
      </article>
    </div>
  );
}
function download(d: Snapshot) {
  const md = [
    "# " + d.name,
    "https://github.com/" + d.name,
    "Snapshot · " + d.at,
    d.description,
    summary(d),
    "## Repository statistics",
    d.stars +
      " stars · " +
      d.forks +
      " forks · " +
      d.open +
      " open issues including PRs",
    "## Languages",
    ...languages(d).map((x) => "- " + x.name + " " + x.pct.toFixed(1) + "%"),
    "## README signals",
    ...Object.entries(d.readme.checks).map(
      ([k, v]) => "- [" + (v ? "x" : " ") + "] " + k,
    ),
    "## Latest commits",
    ...d.commits
      .slice(0, 10)
      .map(
        (c) => "- " + c.sha.slice(0, 7) + " · " + c.author + " · " + c.title,
      ),
  ].join("\n\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
  a.download = d.name.replace("/", "-") + ".md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function call(data: object) {
  const r = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-App": "devlens" },
    body: JSON.stringify(data),
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "Could not load repository.");
  return result;
}
export default function Home() {
  const [data, set] = useState<Result>(),
    [other, compare] = useState<Result>(),
    [tab, page] = useState("Overview"),
    [saved, save] = useState<string[]>([]),
    [query, search] = useState(""),
    [target, pick] = useState("react/react"),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [menu, toggle] = useState(false),
    [profile, results] = useState<Profile[] | null>(null),
    [copied, copy] = useState(false);
  const start = useRef(false);
  const d = data?.data;
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to connect.");
    } finally {
      wait(false);
    }
  };
  function url(repo: string, section: string, vs = "") {
    history.replaceState(
      null,
      "",
      "/?" +
        new URLSearchParams({ repo, view: section, ...(vs ? { vs } : {}) }),
    );
  }
  function load(value: string, force = false, section = "Overview", vs = "") {
    toggle(false);
    run(async () => {
      const repo = value.trim();
      if (!repo.includes("/")) {
        const { repos } = await call({
          action: "profile",
          login: repo.replace(/^@/, ""),
        });
        results(repos);
        return;
      }
      const r = await call({
        action: "repo",
        repo,
        force,
        vs: section === "Compare" ? vs : "",
      });
      set(r);
      save(r.saved);
      search("");
      results(null);
      page(section);
      compare(undefined);
      pick(r.data.name === "react/react" ? "vercel/next.js" : "react/react");
      url(r.data.name, section, vs);
      if (vs && section === "Compare") {
        pick(vs);
        compare(r.comparison || undefined);
        if (!r.comparison)
          fail(
            "Second repository unavailable. Check its name and try Compare again.",
          );
      }
    });
  }
  useEffect(() => {
    if (start.current) return;
    start.current = true;
    const q = new URLSearchParams(location.search);
    load(
      q.get("repo") || presets[0],
      false,
      tabs.find((t) => t === q.get("view")) || tabs[0],
      q.get("vs") || "",
    );
  }, []);
  const bookmark = d && saved.includes(d.name.toLowerCase());
  function switchTo(t: string) {
    page(t);
    if (d) url(d.name, t, t === "Compare" ? other?.data.name : "");
    fail("");
  }
  const metrics = (s: Snapshot) => [
    s.stars,
    s.forks,
    s.open,
    s.commits.length,
    s.pulls.length,
    languages(s)[0]?.name || "—",
    s.readme.words,
    s.license,
  ];
  return (
    <>
      <header>
        <div className="container line">
          <button className="brand" onClick={() => load(presets[0])}>
            <img src="/icon.svg" alt="" />
            DevLens
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (query) load(query);
            }}
          >
            <Search />
            <input
              required
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="GitHub username, owner/repo or URL"
              aria-label="Search GitHub"
            />
            <button disabled={busy}>
              Explore <ChevronRight />
            </button>
          </form>
          <button className="button" onClick={() => toggle(!menu)}>
            <Bookmark />
            Watchlist <span>{saved.length}</span>
          </button>
        </div>
        {menu && (
          <div className="menu">
            <div className="line">
              <b>Watchlist</b>
              <button onClick={() => toggle(false)}>Close</button>
            </div>
            {saved.length === 0 && (
              <p>Save a repo to revisit it in this browser.</p>
            )}
            {saved.map((n) => (
              <button key={n} onClick={() => load(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
      </header>
      <main className="container">
        <div className="presets">
          Examples{" "}
          {presets.map((n) => (
            <button disabled={busy} key={n} onClick={() => load(n)}>
              {n}
            </button>
          ))}
        </div>
        {!d && !error && !profile && (
          <div
            className="loadingReport"
            role="status"
            aria-label="Loading repository"
          >
            <div />
            <div />
            <div />
            <div />
          </div>
        )}
        {busy && d && (
          <div className="busy" role="status">
            Loading…
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {profile && (
          <article>
            <div className="line">
              <h2>Recently pushed · {profile.length} public repositories</h2>
              <button onClick={() => results(null)}>Close</button>
            </div>
            {!profile.length && <p>No public repositories.</p>}
            {profile.map((p) => (
              <button
                className="entry"
                key={p.name}
                onClick={() => load(p.name)}
              >
                <Code2 />
                <div>
                  {p.name}
                  <small>{p.description || p.language}</small>
                </div>
                <Star />
                {fmt(p.stars)}
              </button>
            ))}
          </article>
        )}
        {d && data && !profile && (
          <>
            <div className="title line">
              <div>
                <small className="source">
                  <i />
                  {data.source} · {date(d.at)} · {d.branch}
                </small>
                <h1>
                  <span>{d.name.split("/")[0]} / </span>
                  {d.name.split("/")[1]}{" "}
                  <a
                    aria-label="View on GitHub"
                    href={"https://github.com/" + d.name}
                  >
                    <ArrowUpRight />
                  </a>
                </h1>
                <p>{d.description}</p>
              </div>
              <div className="actions">
                <button
                  className="button"
                  disabled={busy}
                  onClick={() => load(d.name, true, tab, other?.data.name)}
                >
                  <RefreshCw />
                  Sync
                </button>
                <button
                  className="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () =>
                      save(
                        (
                          await call({
                            action: "bookmark",
                            repo: d.name,
                            add: !bookmark,
                          })
                        ).saved,
                      ),
                    )
                  }
                >
                  <Bookmark fill={bookmark ? "currentColor" : "none"} />
                  {bookmark ? "Saved" : "Save"}
                </button>
                <button
                  className="button bright"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(location.href)
                      .then(() => {
                        copy(true);
                        setTimeout(() => copy(false), 2000);
                      })
                      .catch(() => prompt("Copy report link", location.href))
                  }
                >
                  <Share2 />
                  {copied ? "Copied" : "Share"}
                </button>
              </div>
            </div>
            {data.warning && <p>{data.warning}</p>}
            <nav>
              {tabs.map((t) => (
                <button
                  key={t}
                  className={tab === t ? "active" : ""}
                  onClick={() => switchTo(t)}
                >
                  {t}
                </button>
              ))}
            </nav>
            {["Overview", "Report"].includes(tab) && (
              <>
                {tab === "Report" && (
                  <article>
                    <div className="line">
                      <h2>Repository report</h2>
                      <div className="actions">
                        <button className="button" onClick={() => download(d)}>
                          <FileDown />
                          Markdown
                        </button>
                        <button
                          className="button"
                          onClick={() => window.print()}
                        >
                          <Printer />
                          Print / PDF
                        </button>
                      </div>
                    </div>
                    <p className="reportDate">
                      {d.name} · {date(d.at)} · UTC
                    </p>
                    <p>{summary(d)}</p>
                  </article>
                )}
                <div className="stats">
                  {[Star, GitFork, CircleDot, GitPullRequest].map((Icon, i) => (
                    <article key={i}>
                      <div className="line">
                        <span>
                          {
                            [
                              "Stars",
                              "Forks",
                              "Open issues + PRs",
                              "Merged in sample",
                            ][i]
                          }
                        </span>
                        <Icon />
                      </div>
                      <b>
                        {i === 3
                          ? d.pulls.filter((x) => x.state === "merged").length +
                            " / " +
                            d.pulls.length
                          : fmt([d.stars, d.forks, d.open][i])}
                      </b>
                    </article>
                  ))}
                </div>
                <div className="duo">
                  <Chart d={d} />
                  <Languages d={d} />
                </div>
                <div className="duo">
                  <Feed d={d} short />
                  <Heat d={d} />
                </div>
              </>
            )}
            {tab === "Commits" && <Feed d={d} key={d.name} />}
            {tab === "Pull requests" && <Feed d={d} pulls key={d.name} />}
            {tab === "README" && <Readme d={d} />}
            {tab === "Compare" && (
              <article>
                <h2>Compare repositories</h2>
                <form
                  className="filters"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      const r = await call({ action: "repo", repo: target });
                      compare(r);
                      url(d.name, "Compare", r.data.name);
                    });
                  }}
                >
                  <input
                    required
                    aria-label="Second repository"
                    value={target}
                    onChange={(e) => pick(e.target.value)}
                  />
                  <button disabled={busy} className="button bright">
                    <ArrowLeftRight />
                    Compare
                  </button>
                </form>
                {other && (
                  <>
                    <div className="comparison">
                      <b>Metric</b>
                      <b>{d.name}</b>
                      <b>{other.data.name}</b>
                    </div>
                    {[
                      "Stars",
                      "Forks",
                      "Open issues + PRs",
                      "Commits sampled",
                      "PRs sampled",
                      "Top language",
                      "README words",
                      "License",
                    ].map((k, i) => (
                      <div key={k} className="comparison">
                        <span>{k}</span>
                        <span>{metrics(d)[i].toLocaleString("en-US")}</span>
                        <span>
                          {metrics(other.data)[i].toLocaleString("en-US")}
                        </span>
                      </div>
                    ))}
                    <button
                      className="button"
                      onClick={() => {
                        const clean = (s: string) =>
                          s.replaceAll("|", "&#124;").replace(/[\r\n]/g, " ");
                        const rows = compareLanguages(
                          d.languages,
                          other.data.languages,
                        );
                        const pct = (n: number | null) =>
                          n === null ? "—" : n.toFixed(2) + "%";
                        const body = [
                          "# Repository comparison",
                          "",
                          ...[d, other.data].map(
                            (x) =>
                              "- [" +
                              x.name +
                              "](https://github.com/" +
                              x.name +
                              ") · " +
                              x.at,
                          ),
                          "",
                          "| Metric | " +
                            d.name +
                            " | " +
                            other.data.name +
                            " |",
                          "|---|---:|---:|",
                          ...[
                            "Stars",
                            "Forks",
                            "Open issues + PRs",
                            "Commits sampled",
                            "PRs sampled",
                            "Top language",
                            "README words",
                            "License",
                          ].map(
                            (name, i) =>
                              "| " +
                              name +
                              " | " +
                              clean(String(metrics(d)[i])) +
                              " | " +
                              clean(String(metrics(other.data)[i])) +
                              " |",
                          ),
                          "",
                          "## Share of code bytes",
                          "",
                          "| Language | " +
                            d.name +
                            " | " +
                            other.data.name +
                            " |",
                          "|---|---:|---:|",
                          ...rows.map(
                            (x) =>
                              "| " +
                              clean(x.name) +
                              " | " +
                              pct(x.left) +
                              " | " +
                              pct(x.right) +
                              " |",
                          ),
                          "",
                          "A dash indicates unavailable language data.",
                        ].join("\n");
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(
                          new Blob([body], { type: "text/markdown" }),
                        );
                        a.download = "comparison.md";
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                      }}
                    >
                      <FileDown /> Export comparison
                    </button>
                    <h2 className="language-heading">Language mix</h2>
                    <p>
                      Share of code bytes in each repository. A dash means no
                      language data.
                    </p>
                    <div className="comparison">
                      <b>Language</b>
                      <b>{d.name}</b>
                      <b>{other.data.name}</b>
                    </div>
                    {compareLanguages(d.languages, other.data.languages).map(
                      (row) => (
                        <div key={row.name} className="comparison">
                          <span>{row.name}</span>
                          {[row.left, row.right].map((pct, i) => (
                            <span key={i}>
                              {pct === null ? (
                                "—"
                              ) : (
                                <>
                                  {pct > 0 && pct < 0.1
                                    ? "<0.1"
                                    : pct.toFixed(1)}
                                  %
                                  <i
                                    className="share-bar"
                                    style={{ width: pct + "%" }}
                                  />
                                </>
                              )}
                            </span>
                          ))}
                        </div>
                      ),
                    )}
                    <p>
                      Second source · {other.source} · {date(other.data.at)}{" "}
                      {other.warning}
                    </p>
                  </>
                )}
              </article>
            )}
          </>
        )}
        <footer>
          Public GitHub data · Up to 100 default-branch commits and 30 recently
          updated pull requests. Share links open the latest available snapshot.{" "}
          <a href="https://anshtiwari.vercel.app">Ansh Tiwari ↗</a>
        </footer>
      </main>
    </>
  );
}
