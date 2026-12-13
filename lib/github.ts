export type Event = {
  sha: string;
  title: string;
  author: string;
  at: string;
  url: string;
};
export type Pull = {
  title: string;
  number: number;
  state: string;
  at: string;
  url: string;
  author: string;
};
export type Snapshot = {
  name: string;
  description: string;
  stars: number;
  forks: number;
  open: number;
  branch: string;
  pushed: string;
  license: string;
  topics: string[];
  languages: Record<string, number>;
  commits: Event[];
  pulls: Pull[];
  readme: {
    words: number;
    sections: string[];
    checks: Record<string, boolean>;
  };
  at: string;
};
export function parseRepo(value: string) {
  const raw = value
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/i, "");
  return /^[a-z\d][a-z\d-]{0,38}\/[a-z\d_.-]{1,100}$/i.test(raw) &&
    ![".", ".."].includes(raw.split("/")[1])
    ? raw.toLowerCase()
    : "";
}
export async function github(path: string, optional = false) {
  const r = await fetch("https://api.github.com/" + path, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "DevLens-Portfolio",
    },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (optional && [404, 409].includes(r.status)) return null;
  if (!r.ok)
    throw Error(
      r.status === 404
        ? "Public repository or profile not found."
        : r.status === 403 || r.status === 429
          ? "Public GitHub quota reached. Try a saved example or check back later."
          : "GitHub is unavailable. Please try again.",
    );
  return r.json();
}
export function audit(readme: string) {
  const sections = Array.from(readme.matchAll(/^#{1,4}\s+(.+)$/gm), (m) =>
    m[1].slice(0, 90),
  ).slice(0, 15);
  const checks = {
    "Project overview": readme.trim().length > 100,
    "Setup instructions":
      /install|getting started|quick ?start|local development|setup|npm ci/i.test(
        readme,
      ),
    "Usage example": /usage|example|\x60\x60\x60|how to use/i.test(readme),
    "Contribution guide": /contribut/i.test(readme),
    "License information": /licen[cs]e/i.test(readme),
    "Visual preview": /!\[.*?\]\(|<img/i.test(readme),
  };
  return {
    sections,
    checks,
    words: readme.trim().split(/\s+/).filter(Boolean).length,
  };
}
export async function fetchRepo(name: string): Promise<Snapshot> {
  const path = "repos/" + name;
  const info = await github(path);
  const [languages, events, pulls, file] = await Promise.all([
    github(path + "/languages"),
    github(path + "/commits?per_page=100", true),
    github(path + "/pulls?state=all&per_page=30&sort=updated", true),
    github(path + "/readme", true),
  ]);
  return {
    name: info.full_name,
    description: info.description || "",
    stars: info.stargazers_count,
    forks: info.forks_count,
    open: info.open_issues_count,
    branch: info.default_branch,
    pushed: info.pushed_at,
    license: info.license?.spdx_id || "Unknown",
    topics: info.topics || [],
    languages,
    commits: (events || []).map((e: any) => ({
      sha: e.sha,
      title: e.commit.message.split("\n")[0].slice(0, 160),
      author: e.author?.login || "Unlinked",
      at: e.commit.committer.date,
      url: e.html_url,
    })),
    pulls: (pulls || []).map((p: any) => ({
      title: p.title,
      number: p.number,
      state: p.merged_at ? "merged" : p.state,
      at: p.updated_at,
      url: p.html_url,
      author: p.user?.login || "Unknown",
    })),
    readme: audit(
      file?.content ? Buffer.from(file.content, "base64").toString() : "",
    ),
    at: new Date().toISOString(),
  };
}
