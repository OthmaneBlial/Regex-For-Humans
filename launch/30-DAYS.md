# 30 days, one action a day

Written on 24 December 2026, with 42 stars and 5 unique visitors in the last 14 days. The target is 1,000 stars.

**Day 1 is Saturday 26 December 2026.** If you start later, start on a Saturday, because r/webdev only takes projects on Saturdays. Show HN and Product Hunt then still land on a Tuesday.

Every text below is ready to paste. Change anything that doesn't sound like you. Every output it quotes came from a real run.

Three rules for the whole month:

- Never ask for a vote or a star in a post, a message or a group. Hacker News and Product Hunt both forbid it. The site already asks once, after a useful result.
- Answer every comment the same day. If somebody posts a regex that reads badly, open an issue, fix it, and answer with the commit.
- Post from your own account and say that you made it.

**Links**

- Site: `https://othmaneblial.github.io/Regex-For-Humans/`
- Code: `https://github.com/OthmaneBlial/Regex-For-Humans`
- Film: [film.mp4](../site/assets/film.mp4), 16:9, 77 s · [film-vertical.mp4](film-vertical.mp4), 9:16, captions in the picture · [captions](film.srt) · [GIF](../site/assets/readme/demo.gif), 14 s
- Images: [images/](images/), 2540 px wide, real screens and real output

**About the example domain.** Nobody had registered `app-example.com` on 24 December 2026. LinkedIn, X and YouTube turn every domain into a link, so their texts write `app-example[.]com`. Keep it that way.

**About Reddit.** Reddit refuses my tools, so I could not read any subreddit's rules myself. Open the rules link on the day. If it says no projects, skip the day and take the spare action at the end.

| Day | Date | Where | What |
| ---: | --- | --- | --- |
| 1 | Sat 26 Dec | DEV | Article: one dot |
| 2 | Sun 27 Dec | MCP Registry | Publish the server |
| 3 | Mon 28 Dec | VS Code Marketplace | Publish the extension |
| 4 | Tue 29 Dec | LinkedIn | Vertical film |
| 5 | Wed 30 Dec | X | Film |
| 6 | Thu 31 Dec | Glama | Add the MCP server |
| 7 | Fri 1 Jan | Terminal Trove | Submit the CLI |
| 8 | Sat 2 Jan | r/webdev | Showoff Saturday |
| 9 | Sun 3 Jan | GitHub | Open Discussions |
| 10 | Mon 4 Jan | DEV | Article: nine engines |
| 11 | Tue 5 Jan | Hacker News | Show HN, your words |
| 12 | Wed 6 Jan | Hacker News | Answer, fix, answer |
| 13 | Thu 7 Jan | JavaScript Weekly, Node Weekly | One email |
| 14 | Fri 8 Jan | PyCoder's Weekly | Submit the article |
| 15 | Sat 9 Jan | r/regex | Ask for hard patterns |
| 16 | Sun 10 Jan | Bluesky, Mastodon | Engine table |
| 17 | Mon 11 Jan | DEV | Article: 28 letters |
| 18 | Tue 12 Jan | Product Hunt | Launch |
| 19 | Wed 13 Jan | LinkedIn | The slow regex |
| 20 | Thu 14 Jan | awesome-mcp-servers | Pull request |
| 21 | Fri 15 Jan | awesome-regex | Pull request |
| 22 | Sat 16 Jan | r/ClaudeCode | The MCP server |
| 23 | Sun 17 Jan | YouTube | Film and Short |
| 24 | Mon 18 Jan | Changelog News | Submit |
| 25 | Tue 19 Jan | Console | One email |
| 26 | Wed 20 Jan | awesome-claude-code | Form |
| 27 | Thu 21 Jan | awesome-cli-apps-in-a-csv | Issue |
| 28 | Fri 22 Jan | DEV | Article in French |
| 29 | Sat 23 Jan | r/coolgithubprojects | Link post |
| 30 | Sun 24 Jan | DEV and LinkedIn | What 30 days gave |

## Day 1 · Sat 26 Dec · DEV

Paste all of [articles/one-dot.md](articles/one-dot.md), including the lines between the `---`. Change `published: false` to `published: true`.

- Image: already set in the article.
- Link: in the last section.
- Rules: the post must stand on its own and not exist mainly for a link. AI help must be disclosed; the last line does that. [Terms](https://dev.to/terms) · [AI guidelines](https://dev.to/guidelines-for-ai-assisted-articles-on-dev)

## Day 2 · Sun 27 Dec · Official MCP Registry

No text to write. [server.json](../server.json) is ready. Run these from the project folder and approve the GitHub code it shows you.

```sh
brew install mcp-publisher
```

```sh
mcp-publisher login github
```

```sh
mcp-publisher publish
```

- Rules: the npm package must already carry `mcpName`. It does from this release on. [Guide](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx)

## Day 3 · Mon 28 Dec · VS Code Marketplace

The command is in the [launch kit](README.md#needs-othmane). You need a publisher named `othmaneblial` and a token with the Marketplace "Manage" scope.

When the page is live, add its link to `editors/vscode/README.md` and to the install section of the README.

## Day 4 · Tue 29 Dec · LinkedIn

- Video: `film-vertical.mp4`
- Link: put the site in the first comment.
- Rules: original, relevant, not repeated. [Policies](https://www.linkedin.com/legal/professional-community-policies)

> This line decides who gets a login token:
>
> ^https://app.example\.com$
>
> It has a start, an end, and an escaped dot. Its tests pass.
>
> It also accepts app-example[.]com, which is a different domain. The first dot has no backslash, so it means "any character".
>
> I build a free tool that reads a regex back in plain words and shows you a text like that one. It reads patterns from JavaScript, Python, PHP, Go, Java, C#, Ruby and Rust. No AI behind it, no account, and the pattern stays in your browser.
>
> The film is 77 seconds. The domain names are examples, the output is real.

First comment:

> Try your own: https://othmaneblial.github.io/Regex-For-Humans/

## Day 5 · Wed 30 Dec · X

- Video: `film.mp4`
- Rules: one post, no repeated copies, no buying or trading engagement. [Authenticity](https://help.x.com/en/rules-and-policies/authenticity) (the page did not open for my tools; read it once)

> ^https://app.example\.com$
>
> Looks safe. It also lets app-example[.]com in.
>
> One dot has no backslash. I made a free reader that says a regex in plain words and shows what slips through.

Reply to yourself:

> JavaScript, Python, PHP, Go, Java, C#, Ruby, Rust. Runs in your browser, no AI: https://othmaneblial.github.io/Regex-For-Humans/

## Day 6 · Thu 31 Dec · Glama

Go to [glama.ai/mcp/servers](https://glama.ai/mcp/servers), choose **Add Server**, and give the repository address. Sign in with GitHub and claim it.

Then put the badge in `README.md`, in the section about Claude Code, Codex and Cursor. Day 20 needs it.

```md
[![Regex For Humans on Glama](https://glama.ai/mcp/servers/OthmaneBlial/Regex-For-Humans/badges/score.svg)](https://glama.ai/mcp/servers/OthmaneBlial/Regex-For-Humans)
```

Check that the badge address is the one Glama shows on your page.

## Day 7 · Fri 1 Jan · Terminal Trove

Fill in [terminaltrove.com/submit](https://terminaltrove.com/submit/).

- Name: `regex-for-humans`
- Address: `othmaneblial.github.io/Regex-For-Humans`
- Tagline: `Read any regex in plain words, find the text that freezes it, and compare two of them.`
- Source: `https://github.com/OthmaneBlial/Regex-For-Humans`
- Install: `npm install -g regex-for-humans`
- Image: `images/5-terminal.png`
- Rules: ideally cross-platform, an image is required, and it must not be listed already. The paid express lane is not needed.

## Day 8 · Sat 2 Jan · r/webdev

Read the [rules](https://www.reddit.com/r/webdev/about/rules) first. Third-party guides say projects are only allowed on Saturday, with the Showoff Saturday flair, and that nothing commercial is allowed.

- Flair: Showoff Saturday
- Image: `site/assets/readme/demo.gif`

Title:

> A free regex reader that shows you a text your pattern should have refused

Text:

> I build a tool that reads a regex and says it in plain words. The part I use most is the other half: it looks for the classic mistakes and shows a text that gets through because of them.
>
> For `^https://app.example\.com$` it says the first dot matches any character, and shows `https://app-example.com`. One click writes the missing backslash, then runs the same text again.
>
> A few things that were harder than I expected:
>
> - Python, PHP, Go, Java, C#, Ruby and Rust patterns are parsed as they are, but the tests run in your browser's JavaScript engine on an equivalent pattern. The page says when it does that, and refuses when there is no equivalent.
> - For slow patterns it doesn't guess. It builds a hard text, runs it in a worker with a time limit, and reports the time. If it offers a rewrite, that rewrite was compared with the original on many texts first.
> - "No slow text found" is a test, not a proof, so that's what it says.
>
> It's plain JavaScript with no framework and no runtime dependency. No AI, no tracking, and the pattern stays on the page.
>
> Site: https://othmaneblial.github.io/Regex-For-Humans/
> Code: https://github.com/OthmaneBlial/Regex-For-Humans
>
> If you have a regex it reads badly, please post it.

## Day 9 · Sun 3 Jan · GitHub Discussions

Turn on **Settings → General → Features → Discussions**, then start this one and pin it.

Title:

> Show the regex you had to read twice

Text:

> Paste a pattern that took you more than one reading, and say what it was supposed to match. If you can, add one text that surprised you.
>
> Please replace names, domains and customer data with made-up ones.
>
> Every clear case becomes a test in this repository, with a link back to your comment. The patterns that the reader gets wrong are the most useful ones.

## Day 10 · Mon 4 Jan · DEV

Paste [articles/nine-engines.md](articles/nine-engines.md) and set `published: true`. Same rules as day 1. Keep the address of the article for day 14.

## Day 11 · Tue 5 Jan · Show HN

You write this one. HN asks people not to post generated text, in the submission and in the comments. The facts are in [show-hn.md](show-hn.md).

- Link: the site, not the repository, so that people can try it at once.
- When: the first hours count, so choose a time when you can stay. 14:00 to 16:00 in Paris is the morning in New York.
- Rules: the title starts with "Show HN", you made it, people can try it without signing up, and you ask nobody to upvote or comment. [Show HN](https://news.ycombinator.com/showhn.html) · [Guidelines](https://news.ycombinator.com/newsguidelines.html)

## Day 12 · Wed 6 Jan · Answer HN

Answer every comment that is left. Pick the most repeated complaint, fix it, publish the fix, and answer with the link. Nothing else today.

## Day 13 · Thu 7 Jan · JavaScript Weekly and Node Weekly

One email to `editor@cooperpress.com`, the address on their [contact page](https://cooperpress.com/contact). The same team makes both.

Subject:

> A free regex reader, in the browser and with npx

Text:

> Hi,
>
> I made Regex For Humans, a free and open source tool that says a regex in plain words, shows a text it accepts by mistake, and looks for a text that makes it hang.
>
> For JavaScript Weekly: https://othmaneblial.github.io/Regex-For-Humans/
> For Node Weekly: npx regex-for-humans '^(\w+\s?)*$' finds a text of fewer than 30 characters that keeps this regex busy for over a second, and prints a rewrite it has tested.
>
> No dependencies, no AI, MIT license. Code: https://github.com/OthmaneBlial/Regex-For-Humans
>
> Thanks for reading,
> Othmane

- Image: attach `images/2-slow.png`.

## Day 14 · Fri 8 Jan · PyCoder's Weekly

Use the **Submit Your Link** button on [pycoders.com/submissions](https://pycoders.com/submissions) with the address of the day 10 article.

- Title: `The Same Regex, Nine Engines, Five Different Answers`
- Description: `What ^\d{4}$ accepts in Python, JavaScript, PHP, Go, Java, C#, Ruby, Rust and Perl. In Python it also takes a final line break and digits from other scripts; the article shows the strict versions.`
- Rules: they take projects and articles, with no promise to run them.

## Day 15 · Sat 9 Jan · r/regex

Read the [rules](https://www.reddit.com/r/regex/about/rules) first.

Title:

> What would you want a regex explainer to get right?

Text:

> I'm working on a free, open source regex explainer. It reads JavaScript, Python, PCRE, Go, Java, .NET, Ruby and Rust syntax and writes one sentence plus a line for each part.
>
> I test it on 122 well-known patterns, each one compared with its own engine, but those are the ones I thought of. You have seen worse.
>
> If you paste a pattern that its sentence gets wrong, or that it says in a way nobody would, I'll fix it and add it to the tests.
>
> https://othmaneblial.github.io/Regex-For-Humans/
>
> I know the limits so far: patterns with recursion or conditionals can't be tested, only refused with a reason, and a pattern like ^(a|aa)+$ is reported as slow without a rewrite.

## Day 16 · Sun 10 Jan · Bluesky and Mastodon

- Image: `images/engines.png`
- Alt text: `Table. The regex ^\d{4}$ tested in nine engines on 2026 with a final line break, 2026 in Arabic digits, and note, line break, 2026. JavaScript and Go match none. Java and PHP match the first. Rust matches the second. Python, C# and Perl match the first two. Ruby matches the first and the third.`
- Rules: say it is yours, don't repeat it. [Bluesky](https://bsky.social/about/support/community-guidelines). On Mastodon, read the "About" page of your server.

> ^\d{4}$ means "four digits", right?
>
> I ran it in nine engines. Python also takes a final line break and Arabic digits. Ruby takes it on any line of a longer text.
>
> The article, with the strict version for each language: ADDRESS OF THE DAY 10 ARTICLE

## Day 17 · Mon 11 Jan · DEV

Paste [articles/twenty-eight-letters.md](articles/twenty-eight-letters.md) and set `published: true`. Same rules as day 1.

## Day 18 · Tue 12 Jan · Product Hunt

Schedule it the week before. A launch goes live at 12:01 AM Pacific, which is 9:01 in Paris.

- Name: `Regex For Humans`
- Tagline: `Paste a regex, read what it says, see what slips through`
- Tags: Developer Tools, Open Source
- Logo: `images/product-hunt-logo.png`
- Gallery, in this order: `1-read.png`, `2-slow.png`, `3-languages.png`, `4-compare.png`, `6-mcp.png`
- Video: the YouTube address if you moved day 23 forward, otherwise the GIF
- Rules: a personal account, no company account, no paid or requested upvotes. Asking people to visit and comment is fine. [FAQ](https://help.producthunt.com/en/articles/17734646-8-launch-faq-and-myths) · [Promotion](https://help.producthunt.com/en/articles/17734384-5-how-to-promote-your-launch-and-what-to-avoid)

Description:

> Paste a regex from JavaScript, Python, PHP, Go, Java, C#, Ruby or Rust and read it in plain words. Regex For Humans marks the classic mistakes, shows a text that slips through, and finds a text that makes the regex hang. It runs in your browser, in your terminal, in VS Code, and as a local MCP server for Claude Code, Codex and Cursor. Free, open source, no AI and no account.

First comment:

> Hi, I'm Othmane, I made this.
>
> Start with the pattern that is already on the page: ^https://app.example\.com$. It looks like it allows one address. Read the yellow part, then press "Fix the regex".
>
> After that, paste one from your own code. The pattern stays in your browser.
>
> It is not a full debugger. If you want to step through PCRE, regex101 does that well. This is for the moment when you find a regex in a pull request and need to know what it says.
>
> I'd like to know which patterns it reads badly.

## Day 19 · Wed 13 Jan · LinkedIn

- Image: `images/2-slow.png`

> 28 letters and an exclamation mark. That text kept Python busy for 27 seconds on my laptop.
>
> The regex is ^(\w+\s?)*$ and it is meant to check that a text is made of words. Every two letters you add, it takes four times longer. If your server runs a pattern like this on what people type, one form field can block it.
>
> The table, the reason and a version that takes 10 microseconds: ADDRESS OF THE DAY 17 ARTICLE

## Day 20 · Thu 14 Jan · awesome-mcp-servers

A pull request to [punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers), one line in **Developer Tools**, in alphabetical order.

```md
- [OthmaneBlial/Regex-For-Humans](https://github.com/OthmaneBlial/Regex-For-Humans) [![OthmaneBlial/Regex-For-Humans MCP server](https://glama.ai/mcp/servers/OthmaneBlial/Regex-For-Humans/badges/score.svg)](https://glama.ai/mcp/servers/OthmaneBlial/Regex-For-Humans) 📇 🏠 🍎 - Read a regex in plain words, run it on texts, look for a text that makes it hang, and compare two regexes. For JavaScript, Python, PHP, Go, Java, .NET, Ruby and Rust patterns.
```

- Commit and title: `Add Regex For Humans`
- Description: `Adds a local regex server. The Glama badge is in the project README.`
- I only marked macOS 🍎, the system I tested. Add 🪟 and 🐧 after you have run it there.
- Rules: the README must link to the Glama page (day 6), one server per line. [Contributing](https://github.com/punkpeye/awesome-mcp-servers/blob/main/CONTRIBUTING.md)

## Day 21 · Fri 15 Jan · awesome-regex

A pull request to [aloisdg/awesome-regex](https://github.com/aloisdg/awesome-regex), section **Explanation**, in alphabetical order.

```md
- [Regex For Humans](https://othmaneblial.github.io/Regex-For-Humans/) - Reads a regex from eight languages in plain words, shows a text it accepts by mistake and finds one that makes it slow. Open source.
```

- Commit: `Add Regex For Humans`
- Rules: one pull request per entry, short description. The last change to this list was in October 2024, so it may take a while. [Contributing](https://github.com/aloisdg/awesome-regex/blob/master/CONTRIBUTING.md)

## Day 22 · Sat 16 Jan · r/ClaudeCode

Read the [rules](https://www.reddit.com/r/ClaudeCode/about/rules) first. If projects are not allowed there, look at [r/mcp](https://www.reddit.com/r/mcp/about/rules).

- Image: `images/6-mcp.png`

Title:

> A local MCP server that makes Claude read its regex back before using it

Text:

> Models write regexes that look right. I wanted Claude Code to check them with something that isn't a model.
>
> `claude mcp add regex -- npx -y regex-for-humans --mcp`
>
> It adds three tools: explain a regex, run it on texts that must and must not match, and compare two regexes to find a text where they disagree. A parser and fixed rules write the answers. It runs on your machine and makes no network call of its own.
>
> The image is the real answer for `^https://app.example\.com$`. Reading "any character" in the middle of a domain name is usually enough for the model to fix it.
>
> I put this in my CLAUDE.md: "Before you add or change a regex, check it with explain_regex and test_regex, including texts that must not match."
>
> Tests for other languages run in JavaScript on an equivalent pattern, and the answer says so. Code: https://github.com/OthmaneBlial/Regex-For-Humans

Only keep "usually enough" and the CLAUDE.md sentence if they are true for you by then.

## Day 23 · Sun 17 Jan · YouTube

Upload `film.mp4`, and `film-vertical.mp4` as a Short.

- Title: `One dot let a stranger in | Regex For Humans`
- Captions: `launch/film.srt`
- Thumbnail: `site/assets/film-poster.jpg`
- Audience: not made for kids. The voice is synthetic; the altered content question is about realistic scenes that did not happen, which this film does not have. Read the question and answer it yourself.

Description:

> ^https://app.example\.com$ looks like it allows one address. It also lets app-example[.]com in.
>
> The bug, the fix, and a regex that hangs on 27 characters. The domain names are examples. Every screen and every output is from the real tool.
>
> Try it: https://othmaneblial.github.io/Regex-For-Humans/
> Code: https://github.com/OthmaneBlial/Regex-For-Humans
>
> The voice is synthetic (ElevenLabs).

## Day 24 · Mon 18 Jan · Changelog News

Sign in and submit at [changelog.com/news/submit](https://changelog.com/news/submit).

- URL: `https://github.com/OthmaneBlial/Regex-For-Humans`
- Title: `Regex For Humans reads a regex back to you in plain words`
- What's interesting about it:

> It takes a pattern from eight languages and says it in one sentence. Then it does two things I kept wanting from an explainer: it shows a text that gets through by mistake, and it measures a text that makes the pattern hang instead of only warning about nested repeats. When it offers a rewrite, it has compared it with the original first and says on how many texts. No AI, no dependency, runs in the browser, in a terminal and as an MCP server.

- Rules: your own work is welcome, tutorials and commercial products are not.

## Day 25 · Tue 19 Jan · Console

One email to `hello@console.dev`, the address on their [selection page](https://console.dev/selection-criteria).

Subject:

> Tool: Regex For Humans, reads a regex in plain words

Text:

> Hi,
>
> Regex For Humans is a free, open source tool for developers who meet a regex they can't read. It works on patterns from JavaScript, Python, PHP, Go, Java, C#, Ruby and Rust.
>
> On your criteria: no signup, a browser version and a CLI (npx regex-for-humans), a JavaScript API, dark mode, keyboard access, a VS Code extension and a local MCP server.
>
> What it doesn't do: it runs tests in JavaScript, not in each language's own engine, and it says so on the page.
>
> https://othmaneblial.github.io/Regex-For-Humans/
> https://github.com/OthmaneBlial/Regex-For-Humans
>
> Othmane

## Day 26 · Wed 20 Jan · awesome-claude-code

Use their [form](https://github.com/hesreallyhim/awesome-claude-code/issues/new?template=recommend-resource.yml) in the browser. A pull request or the `gh` command is not accepted, and a person has to send it.

- Name: `Regex For Humans`
- Link: `https://github.com/OthmaneBlial/Regex-For-Humans`
- Description: `Local MCP server that explains a regex part by part, runs it on texts and measures whether a text makes it hang. Patterns from eight languages, no network access, no dependencies.`
- Rules: older than 14 days with recent work, or 100 stars; one resource at a time; a description and not a pitch; no emoji. [Contributing](https://github.com/hesreallyhim/awesome-claude-code/blob/main/CONTRIBUTING.md)

## Day 27 · Thu 21 Jan · awesome-cli-apps-in-a-csv

Search the list for the name, then open an issue at [toolleeo/awesome-cli-apps-in-a-csv](https://github.com/toolleeo/awesome-cli-apps-in-a-csv/issues).

Title: `Add regex-for-humans`

```text
name: regex-for-humans
homepage: https://othmaneblial.github.io/Regex-For-Humans/
git: https://github.com/OthmaneBlial/Regex-For-Humans.git
description: Explain a regex in plain words, find a text that makes it hang, and compare two regexes. Reads JavaScript, Python, PHP, Go, Java, .NET, Ruby and Rust patterns.
```

- Rules: name, description, and a homepage or a git address. [How to contribute](https://github.com/toolleeo/awesome-cli-apps-in-a-csv/blob/master/CONTRIBUTING.md)

## Day 28 · Fri 22 Jan · DEV, in French

Paste [articles/un-point.md](articles/un-point.md) and set `published: true`. Same rules as day 1. Read it aloud once: it is your language and people will hear it if it isn't.

## Day 29 · Sat 23 Jan · r/coolgithubprojects

Read the [rules](https://www.reddit.com/r/coolgithubprojects/about/rules) first.

- Link: `https://github.com/OthmaneBlial/Regex-For-Humans`

Title:

> Regex For Humans: reads a regex in plain words and shows a text it accepts by mistake (JavaScript, no dependencies)

## Day 30 · Sun 24 Jan · What 30 days gave

Get the numbers:

```sh
gh api repos/OthmaneBlial/Regex-For-Humans --jq .stargazers_count
```

```sh
gh api repos/OthmaneBlial/Regex-For-Humans/traffic/views --jq .uniques
```

```sh
gh api repos/OthmaneBlial/Regex-For-Humans/traffic/popular/referrers --jq '.[] | "\(.referrer) \(.uniques)"'
```

Fill the blanks and post it on DEV and LinkedIn, whatever the numbers are.

> On 24 December my regex reader had 42 stars and 5 visitors in two weeks. I posted something about it every day for 30 days.
>
> Today: ___ stars, ___ visitors in the last two weeks.
>
> What worked: ___
> What did nothing: ___
> The most useful comment: ___
>
> I'd do ___ again, and not ___.

## Spare actions

Use one when a day falls through.

- Write one [good first issue](issues.md) on GitHub from the drafts.
- Submit to [Uneed](https://www.uneed.best/submit-a-tool): the free queue, no paid slot.
- Post one of the older articles on DEV: [100 everyday tasks](articles/everyday-regexes.md), [what your AI regex accepts](articles/what-your-ai-regex-accepts.md), [when two regexes are equal](articles/regex-equivalence.md).

## Not yet, and why

- **Lobsters**: you need an invitation, and new members may not post their own work for 70 days. [Rules](https://lobste.rs/about)
- **awesome-nodejs**: asks for 100 stars. Send it after you pass that. [Rules](https://github.com/sindresorhus/awesome-nodejs/blob/main/contributing.md)
- **analysis-tools-dev/static-analysis**: needs more than one human contributor. [Rules](https://github.com/analysis-tools-dev/static-analysis/blob/master/CONTRIBUTING.md)
- **awesome-vscode**: needs the Marketplace link from day 3. [Rules](https://github.com/viatsko/awesome-vscode/blob/master/CONTRIBUTING.md)

Rules were read on 24 December 2026, except where a line says otherwise.
