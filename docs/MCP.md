# MCP server

Assistants write regexes that look right. This server lets Claude Code, Codex, Cursor and other MCP clients read a regex back in plain words, run it, and look for a text that freezes it, before the regex reaches your code.

It runs on your computer over standard input and output. It has no account, no network access and no dependency.

## Install

Claude Code:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

Codex:

```sh
codex mcp add regex -- npx -y regex-for-humans --mcp
```

Cursor, in `.cursor/mcp.json`, and most other clients:

```json
{
  "mcpServers": {
    "regex": {
      "command": "npx",
      "args": ["-y", "regex-for-humans", "--mcp"]
    }
  }
}
```

## Tools

| Tool | What it answers |
| --- | --- |
| `explain_regex` | What does this regex match, part by part? How does its engine differ? Can a text make it slow, and is there a tested fix? |
| `test_regex` | Does it match the texts it should, and leave the others alone? A regex that hangs is stopped and reported. |
| `compare_regexes` | On which texts do these two regexes find something different? |

Each tool takes a bare pattern, a `/literal/flags` or the whole line of code, for JavaScript, Python, PHP, Go, Java, .NET, Ruby or Rust. Patterns from other engines are tested in JavaScript on an equivalent pattern; the answer says when that is the case, and when JavaScript cannot run the pattern at all.

Ask your assistant to use it:

> Before you add or change a regex, check it with explain_regex and test_regex, including texts that must not match.

## What it cannot tell you

"No slow text found" and "No difference found" mean that the texts it tried showed nothing. They are tests, not proofs. Times are measured in Node.js; your engine can be faster or slower.
