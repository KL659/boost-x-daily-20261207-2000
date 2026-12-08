// Boost make.fun's newest posts on X — entry manifest writer.
//
// The entry's work is the X posts listed in POSTS.json (up to 4 quote posts,
// each tied to a different @makefunai pool post, each carrying make.fun /
// @makefunai and the entry's play code, with the same account liking each
// pool post it answers). This program validates that list and writes a
// summary manifest for the grader.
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

const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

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
  const summary = {
    competition: "boost-x-daily-20261207-2000",
    title: "Boost make.fun's newest posts on X",
    posts: valid,
    count: valid.length,
    invalid: invalid.length,
    generated_at: new Date().toISOString(),
  };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8",
  );
  console.log(
    `Boost X entry: ${valid.length} post(s) listed, ${invalid.length} invalid.`,
  );
  console.log(`Summary written to ${join(outDir, "summary.json")}`);
}

main();
