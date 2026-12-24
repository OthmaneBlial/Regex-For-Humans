import { appendFile, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { escapeControls } from "../src/display.js";
import { SOURCE_LIMIT } from "./javascript-regex.js";
import { REVIEW_MARKER, renderReview } from "./pull-request-review.js";
import { flavorOf } from "./source-regexes.js";

const MAX_FILES = 32;
const MAX_BODY_BYTES = 3 * 1024 * 1024;

function decodeFile(file) {
  if (
    file?.encoding !== "base64" ||
    typeof file.content !== "string" ||
    !Number.isInteger(file.size) ||
    file.size > SOURCE_LIMIT
  )
    return null;
  const text = Buffer.from(file.content, "base64");
  if (text.length !== file.size || text.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(text);
  } catch {
    return null;
  }
}

export async function reviewPullRequest({ event, repository, request, summary }) {
  const pull = event.pull_request;
  const head = pull?.head?.sha;
  const base = pull?.base?.sha;
  if (
    !/^[\w.-]+\/[\w.-]+$/u.test(repository) ||
    !Number.isInteger(pull?.number) ||
    !/^[\da-f]{40}$/u.test(head ?? "") ||
    !/^[\da-f]{40}$/u.test(base ?? "")
  )
    return;

  const root = `/repos/${repository}`;
  const route = `${root}/pulls/${pull.number}`;
  const current = async () => (await request(route))?.head?.sha === head;
  if (!(await current())) return;
  const files = [];
  let limited = false;
  let eligible = 0;
  for (let page = 1; page <= 3; page += 1) {
    const listed = await request(`${route}/files?per_page=100&page=${page}`);
    for (const file of listed) {
      if (
        !flavorOf(file.filename) ||
        !["added", "modified", "renamed"].includes(file.status) ||
        typeof file.patch !== "string" ||
        !/^[\da-f]{40}$/u.test(file.sha ?? "")
      )
        continue;
      if (eligible++ >= MAX_FILES) {
        limited = true;
        break;
      }
      let blob;
      try {
        blob = await request(`${root}/git/blobs/${file.sha}`);
      } catch (error) {
        if (error.status === 413) continue;
        throw error;
      }
      const after = decodeFile(blob);
      if (after === null) continue;
      files.push({
        path: file.filename,
        previousPath: file.previous_filename,
        patch: file.patch,
        after,
      });
    }
    if (listed.length < 100 || limited) break;
    if (page === 3) limited = true;
  }
  let body = await renderReview(files, head);
  if (!body || !(await current())) return;
  if (limited)
    body += "\nReview covers the first 32 eligible files from up to 300 changed files.\n";
  if (pull.head.repo?.full_name !== repository || pull.user?.login === "dependabot[bot]") {
    await summary(body);
    return;
  }

  const comments = `${root}/issues/${pull.number}/comments`;
  try {
    for (let page = 1; page <= 10; page += 1) {
      const existing = await request(`${comments}?per_page=100&page=${page}`);
      if (!(await current())) return;
      const botComment = existing.find(
        (comment) =>
          comment.user?.login === "github-actions[bot]" && comment.body?.startsWith(REVIEW_MARKER),
      );
      if (botComment) {
        if (botComment.body !== body)
          await request(`${root}/issues/comments/${botComment.id}`, { method: "PATCH", body });
        return;
      }
      if (existing.length < 100) {
        await request(comments, { method: "POST", body });
        return;
      }
    }
  } catch (error) {
    if (![403, 404].includes(error.status)) throw error;
  }
  await summary(body);
}

function apiRequest(url, token) {
  return async (route, update) => {
    const response = await fetch(`${url}${route}`, {
      method: update?.method ?? "GET",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        ...(update ? { "content-type": "application/json" } : {}),
      },
      ...(update ? { body: JSON.stringify({ body: update.body }) } : {}),
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      const error = new Error(`GitHub returned HTTP ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    let total = 0;
    const chunks = [];
    for await (const chunk of response.body) {
      total += chunk.byteLength;
      if (total > MAX_BODY_BYTES) {
        const error = new Error("GitHub response exceeded the review limit.");
        error.status = 413;
        throw error;
      }
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  };
}

async function run() {
  const env = process.env;
  if (env.GITHUB_EVENT_NAME !== "pull_request") return;
  const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, "utf8"));
  await reviewPullRequest({
    event,
    repository: env.GITHUB_REPOSITORY,
    request: apiRequest(env.GITHUB_API_URL, env.REGEX_REVIEW_TOKEN),
    summary: (body) => appendFile(env.GITHUB_STEP_SUMMARY, body),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await run();
  } catch (error) {
    console.error(
      `Regex review unavailable. ${escapeControls(error.message).replaceAll("\n", " ").replaceAll("\r", " ")}`,
    );
    if (process.env.REGEX_REVIEW_STRICT === "true") process.exitCode = 1;
  }
}
