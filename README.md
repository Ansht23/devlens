# DevLens

[Explore DevLens](https://devlens-ansht23.vercel.app) · [Compare Next.js and React](https://devlens-ansht23.vercel.app/?repo=vercel%2Fnext.js&view=Compare&vs=react%2Freact)

A public GitHub repository explorer built with Next.js, TypeScript and Neon PostgreSQL.

![DevLens overview](preview.jpg)

## Try it

Search a GitHub username to browse the 60 most recently pushed public repositories, or paste an owner/repo name. Filter commits and pull requests, inspect the README, compare two repositories and export a Markdown report. The print view supports saving as PDF.

## What the numbers mean

- Stars and forks come from GitHub's repository metadata. The open count includes issues and pull requests. Language percentages measure code bytes.
- The activity map samples up to 100 default-branch commits over 13 weeks using committer dates in UTC. The merge count covers up to 30 recently updated pull requests. These are samples, not lifetime activity totals or measures of developer productivity.
- README signals use keyword and Markdown checks. Report summaries are deterministic. No AI service, OAuth connection or private repository access is used.
- Neon stores cached reports, profile results and watchlists. A random browser cookie identifies your watchlist. Clearing your cookies loses access.
- GitHub's public API has shared request limits. Cached results last 30 minutes. Manual sync has a three-minute cooldown. Bundled examples in lib/examples.json include their collection times and load without an upstream request. Choose Sync to request updated data. If GitHub is unavailable, previously saved snapshots are labeled.
- Share links describe the selected repository and view. They show the latest available snapshot, not a permanent archive.

## Run it locally

Use Node.js 24 or newer, npm and a dedicated empty PostgreSQL database. Set DATABASE_URL in an untracked .env.local file. For Neon, use the pooled connection string. The API creates its tables when it first connects. Never share the database URL or commit it to Git.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. In a second terminal, run `npm test` against the running app. Tests create isolated sample records. Set BASE_URL to test a different deployment. For a production build use `npm run build` and `npm start`.

## Deploy

Use Vercel's Next.js preset, configure DATABASE_URL as a sensitive server environment variable and keep the function region near the database. No paid services or API keys are required beyond hosting and PostgreSQL. Use sample data only.
