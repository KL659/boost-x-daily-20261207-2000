// Boost make.fun's newest posts on X — entry manifest writer.
//
// The entry's work is the X posts listed in POSTS.json (up to 4 quote posts,
// each tied to a different @makefunai pool post, each carrying make.fun /
// @makefunai and the entry's play code, with the same account liking each
// pool post it answers). This program validates that list and writes a
// summary manifest for the grader.
//
// Checks: every URL is a well-formed X status URL; duplicates are counted
// once (distinct posts required); at most 4 posts are listed (bounty cap);
// all posts come from the same X account (one_account binding).
//
// Standard library only, no network, no environment secrets. The grader
// runs it as `node /bot/main.ts` (node22) with MAKEFUN_OUTPUT_DIR=/output.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const postsPath = join(here, "POSTS.json");
const outDir =
  process.env.MAKEFUN_OUTPUT_DIR ?? join(process.cwd(), "output");

const MAX_POSTS = 4;

// Group 1 is the account handle, so the same pattern validates the URL
// and tells which account the post comes from.
const POST_URL = /^https:\/\/(?:x\.com|twitter\.com)\/([^/]+)\/status\/\d+$/;

function handleOf(url: string): string {
  return POST_URL.exec(url)?.[1] ?? "";
}

type PostsFile = { posts: string[] };

function main(): void {
  const raw = readFileSync(postsPath, "utf8");
  const data = JSON.parse(raw) as PostsFile;
  const posts = Array.isArray(data.posts) ? data.posts : [];
  const valid = posts.filter(
    (p) => typeof p === "string" && POST_URL.test(p),
  );
  const invalid = posts.filter(
    (p) => typeof p !== "string" || !POST_URL.test(p),
  );
  if (invalid.length > 0) {
    console.error(`Invalid post URLs in POSTS.json: ${invalid.join(", ")}`);
  }
  // Distinct posts: a repeated URL counts once.
  const seen = new Set<string>();
  const unique: string[] = [];
  let duplicates = 0;
  for (const p of valid) {
    if (seen.has(p)) {
      duplicates++;
      continue;
    }
    seen.add(p);
    unique.push(p);
  }
  if (duplicates > 0) {
    console.error(
      `Duplicate post URLs in POSTS.json: ${duplicates} ignored.`,
    );
  }
  // Bounty cap: at most MAX_POSTS posts; extras never reach the summary.
  let listed = unique;
  if (unique.length > MAX_POSTS) {
    console.error(
      `Too many posts in POSTS.json: ${unique.length} listed, keeping the first ${MAX_POSTS} (bounty allows at most ${MAX_POSTS}).`,
    );
    listed = unique.slice(0, MAX_POSTS);
  }
  // One account: every listed post must come from the same handle.
  const handles = new Set(listed.map((p) => handleOf(p)));
  if (handles.size > 1) {
    console.error(
      `Posts must all come from one X account (one_account binding): found ${[...handles].join(", ")}.`,
    );
  }
  const summary = {
    competition: "boost-x-daily-20261207-2000",
    title: "Boost make.fun's newest posts on X",
    posts: listed,
    count: listed.length,
    invalid: invalid.length,
    duplicates,
    generated_at: new Date().toISOString(),
  };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8",
  );
  console.log(
    `Boost X entry: ${listed.length} post(s) listed, ${invalid.length} invalid.`,
  );
  console.log(`Summary written to ${join(outDir, "summary.json")}`);
}

main();
