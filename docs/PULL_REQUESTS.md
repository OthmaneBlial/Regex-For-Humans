# Read regexes in a pull request

Copy the [example workflow](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/launch/regex-review.yml) to `.github/workflows/regex-review.yml` in a repository with GitHub Actions enabled. For a fixed version, put a reviewed full commit SHA after `OthmaneBlial/Regex-For-Humans@` in the workflow.

On an ordinary `pull_request` event, the action reads changed JavaScript and TypeScript files as text and finds regex literals with a TypeScript syntax tree. A new pattern gets a plain-English reading. When a hunk has a single clear replacement, the report also shows the previous reading and any generated example with a different result. Example tests use the original JavaScript flags and a worker deadline.

The job reads pull request metadata, patches and source blobs. It has no checkout step. The action installs its pinned syntax parser from its own directory with lifecycle scripts disabled. The job updates its own comment on an internal pull request and writes to the job summary for forks or a read-only token. It leaves no new comment when no regex literal changed. Each report names the head commit it checked.

The review checks up to 32 eligible source files and shows up to 12 patterns. JavaScript and TypeScript regex literals are supported, including JSX and TSX files. Generated patterns and files with incomplete patches or syntax errors can be skipped. The action identifies specific structural findings when it has editable rules, and the examples cover only the inputs shown.

## Run the local checks

```sh
npm --prefix integrations ci --ignore-scripts
npm --prefix integrations test
```

The tests use a local API substitute for fork summaries, internal comment creation and updates, and stale commits. The action keeps failures informational by default. Set `strict: 'true'` on its `with` inputs to make an execution failure fail the step.
