# Read regexes in a pull request

Copy the [example workflow](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/launch/regex-review.yml) to `.github/workflows/regex-review.yml` in a repository with GitHub Actions enabled. It pins the reviewed action commit. Review and update that full SHA when you adopt a newer version.

On an ordinary `pull_request` event, the action reads the changed files as text and finds their regexes: literals in JavaScript and TypeScript, and patterns passed to the usual regex functions in Python, PHP, Go, Java, C#, Ruby and Rust. For each changed regex, the comment gives:

- a plain-English reading, and what differs in its engine;
- short texts it matches and near misses it does not;
- the texts on which it now behaves differently, when the hunk has a single clear replacement;
- the text that makes it slow, with a tested faster version when one exists.

The job reads pull request metadata, patches and source blobs. It has no checkout step. The action installs its pinned syntax parser from its own directory with lifecycle scripts disabled. The job updates its own comment on an internal pull request and writes to the job summary for forks or a read-only token. It leaves no new comment when no regex changed. Each report names the head commit it checked.

The review checks up to 32 eligible source files and shows up to 12 patterns. Patterns assembled from several strings, and files with incomplete patches or syntax errors, can be skipped. Regexes run in Node.js; patterns from other engines run as an equivalent JavaScript pattern. The examples and the speed check cover only the texts that were tried.

## Run the local checks

```sh
npm --prefix integrations ci --ignore-scripts
npm --prefix integrations test
```

The tests use a local API substitute for fork summaries, internal comment creation and updates, and stale commits. The action keeps failures informational by default. Set `strict: 'true'` on its `with` inputs to make an execution failure fail the step.
