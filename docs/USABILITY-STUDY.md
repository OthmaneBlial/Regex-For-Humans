# Usability and accessibility review

**Status: not run with external participants.** This file is a protocol and evidence template. Automated browser tests and an accessibility tree are not a substitute for a new user's experience or a screen reader session.

## Study protocol

Invite at least three people who have not seen the project. Record the browser, device and deployed version. Start with a fresh browser profile at the [public homepage](https://othmaneblial.github.io/Regex-For-Humans/). Give each prompt without naming any controls, recipes or rule syntax.

1. **Read in under 10 seconds.** Put `/^[a-z]+(?:-[a-z]+)*$/` on the clipboard, then hand over the open homepage. Say “You copied this regex from a pull request. What would it accept?” Stop the timer when the participant explains that it covers the entire text, with lowercase letter groups separated by single dashes. If their explanation is vague, record it as given and use `red-blue`, `Red-blue` and `red--blue` to check their understanding afterward.
2. **Write and test in under a minute.** Start on the homepage. Say “Get me a JavaScript regex that accepts exactly four ASCII digits and rejects anything with extra characters. Test it with `0427` and `x0427`, then copy it.” Stop the timer after the participant demonstrates both verdicts and copies the pattern. Check the copied regex in JavaScript against the same examples and `0427x`.
3. **Edit and explain.** Ask the participant to change the prefixed-identifier recipe to use their own prefix, verify a match and a near miss, then explain the difference. If there is time, ask them to explain a rejected character in the exclusion recipe or the effects of `m` and `.*` in the line-rule recipe.

Start timing each task when you finish its prompt. Record the elapsed seconds, where the participant first looked and any help given. For an unfinished task, record the elapsed time and what stopped them. Ask permission before recording a screen or voice. Keep only anonymized observations in the repository.

After the tasks, ask whether installing Node/npm is a barrier to using the CLI, whether the browser workshop is enough, and which operating system/architecture they would need for an executable without Node. Record the concrete reason; this informs the [distribution decision](DISTRIBUTION.md) rather than assuming demand for binaries.

| Session | Version and environment | Read seconds and accuracy | Write seconds and copied regex result | Help given or sticking point | Follow-up change |
| --- | --- | --- | --- | --- | --- |
| Participant A | Pending | Pending | Pending | Pending | Pending |
| Participant B | Pending | Pending | Pending | Pending | Pending |
| Participant C | Pending | Pending | Pending | Pending | Pending |

## Accessibility review protocol

- Automated: run `npm run test:browser`. The axe checks cover WCAG A/AA rules that can be detected automatically in the ready and error states on desktop and mobile. Record the run and version; a green result does not prove full WCAG conformance.
- Keyboard: from the top of the page, reach the skip link, recipes, editor, flag toggles, copy button, match-mode selector and all example controls. Verify visible focus and the ability to activate each control without a mouse.
- Screen reader: on at least one actual screen reader/browser pair, read the page headings and landmarks, interact with the editor and recipe controls, trigger an invalid rule and a failed example, then confirm the changed status and diagnostic are announced usefully. Record system, browser, reader, findings and fixes here.
- Mobile: check 320 px and 390 px widths for horizontal overflow and readable control labels; inspect the real rendered page, not only viewport metrics.

**Historical local evidence (19 September 2026):** 10 accessibility browser tests passed. Manual inspection covered the workshop at 1280, 390 and 320 px and the guide at 1280 and 390 px.

**Accessibility regression (27 September 2026):** Example text fields, expected-result selectors and remove buttons have distinct numbered accessible names.

**Archived GitHub Actions evidence (28 September 2026):** [Run `36364750202`](https://github.com/OthmaneBlial/Regex-For-Humans/actions/runs/36364750202) passed 46 browser tests on Linux Chromium at 1280×800 desktop and 390×844 mobile viewports, including 14 accessibility tests. Keyboard tests cover the skip link, syntax link, regex options, copy button and match mode. GitHub Actions is disabled; the latest local verification is recorded in [TESTING.md](TESTING.md). Real screen-reader and participant sessions remain unverified.
