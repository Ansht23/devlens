import {
  db,
  body,
  identity,
  str,
  check,
  reply,
  failure,
  Bad,
} from "../../../lib/db";
import {
  parseRepo,
  fetchRepo,
  github,
  type Snapshot,
} from "../../../lib/github";
import seeds from "../../../lib/examples.json";
const examples = seeds as unknown as Record<string, Snapshot>;
examples["react/react"] = examples["facebook/react"];
let setup: Promise<unknown> | undefined;
async function init() {
  await (setup ??= db
    .query(
      `
 CREATE TABLE IF NOT EXISTS reports(name text PRIMARY KEY,data jsonb NOT NULL,updated timestamptz DEFAULT now());
 CREATE TABLE IF NOT EXISTS bookmarks(account text,name text,created timestamptz DEFAULT now(),PRIMARY KEY(account,name));
 CREATE TABLE IF NOT EXISTS profiles(login text PRIMARY KEY,repos jsonb,updated timestamptz DEFAULT now());`,
    )
    .catch((e) => {
      setup = undefined;
      throw e;
    }));
}
async function repo(name: string, force: boolean) {
  const cached = (
    await db.query(
      "select data,updated>now()-interval '30 minutes' fresh,updated>now()-interval '3 minutes' cooldown from reports where name=$1",
      [name],
    )
  ).rows[0];
  if (cached && ((cached.fresh && !force) || cached.cooldown))
    return {
      data: cached.data,
      source: "Cached",
      warning:
        force && cached.cooldown
          ? "Recently synced. Refresh is available every three minutes."
          : "",
    };
  if (!force && !cached && examples[name])
    return { data: examples[name], source: "Saved example" };
  try {
    const data = await fetchRepo(name);
    await db.query(
      "insert into reports(name,data) values($1,$2) on conflict(name) do update set data=excluded.data,updated=now()",
      [name, data],
    );
    return { data, source: "GitHub" };
  } catch (e) {
    const warning =
      e instanceof Error && e.message.length < 110
        ? e.message
        : "Live sync unavailable.";
    if (cached || examples[name])
      return {
        data: cached?.data || examples[name],
        source: "Offline snapshot",
        warning,
      };
    throw new Bad(warning);
  }
}
async function run(req: Request) {
  const b = await body(req);
  await init();
  const uid = await identity();
  if (b.action === "profile") {
    const login = str(b.login, 39).toLowerCase();
    check(/^[a-z0-9][a-z0-9-]*$/.test(login), "Enter a GitHub username.");
    const old = (
      await db.query(
        "select repos from profiles where login=$1 and updated>now()-interval '30 minutes'",
        [login],
      )
    ).rows[0];
    if (old) return reply({ repos: old.repos });
    const result = await github(
      "users/" + login + "/repos?sort=pushed&per_page=60&type=owner",
    ).catch((e) => {
      throw new Bad(e.message);
    });
    const repos = result.map((r: any) => ({
      name: r.full_name,
      description: r.description,
      stars: r.stargazers_count,
      language: r.language,
    }));
    await db.query(
      "insert into profiles(login,repos) values($1,$2) on conflict(login) do update set repos=excluded.repos,updated=now()",
      [login, JSON.stringify(repos)],
    );
    return reply({ repos });
  }
  const name = parseRepo(str(b.repo, 180));
  check(name, "Enter owner/repo or a public GitHub repository URL.");
  const saved = async () =>
    (
      await db.query(
        "select name from bookmarks where account=$1 order by created desc",
        [uid],
      )
    ).rows.map((r) => r.name);
  if (b.action === "bookmark") {
    if (b.add) {
      check(
        (await saved()).length < 40,
        "Your watchlist holds 40 repositories.",
      );
      await db.query(
        "insert into bookmarks values($1,$2) on conflict do nothing",
        [uid, name],
      );
    } else
      await db.query("delete from bookmarks where account=$1 and name=$2", [
        uid,
        name,
      ]);
    return reply({ saved: await saved() });
  }
  check(b.action === "repo");
  if (b.vs) {
    const secondary = async () => {
      const other = parseRepo(str(b.vs, 180));
      check(other, "Check the second repository name.");
      if (other === name) throw new Bad("Choose a different repository.");
      return repo(other, false);
    };
    const [primary, comparison, bookmarks] = await Promise.all([
      repo(name, b.force === true),
      secondary().catch(() => null),
      saved(),
    ]);
    return reply({ ...primary, comparison, saved: bookmarks });
  }
  const result = await repo(name, b.force === true);
  return reply({ ...result, saved: await saved() });
}
export const POST = (req: Request) => run(req).catch(failure);
