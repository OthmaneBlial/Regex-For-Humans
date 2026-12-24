# Regex For Humans for VS Code

Hover over a regex to read it in plain words, part by part. Regexes that a text can freeze are underlined, with the text that proves it and a tested replacement.

Works in JavaScript, TypeScript, JSX, TSX, Python, PHP, Go, Java, C#, Ruby and Rust. Readings are in English, French, Spanish or Chinese.

- **Hover** to read what the pattern matches, and where its engine differs from the others.
- **Slow regexes** are found when you open or save a file. The regex runs in a separate thread that is stopped after a second, so it never blocks the editor.
- **Quick fix** replaces a slow regex with a version that found the same matches in every test text. It appears only when such a version exists.
- **Copy Regex as English Rules**, in the Command Palette, turns a JavaScript regex into editable rules.

Everything runs on your computer. The workshop opens in your browser only when you choose its link.

"No warning" means that no attack text was slow. It is a test, not a proof. Times are measured in JavaScript; your engine can be faster or slower. Go and Rust read any text in linear time, so their regexes are never underlined.

## Settings

| Setting | Default | |
| --- | --- | --- |
| `regexForHumans.language` | `auto` | Language of the readings: `auto`, `en`, `fr`, `es` or `zh-CN` |
| `regexForHumans.checkSpeed` | `true` | Look for slow regexes when a file is opened or saved |

## Limits

In JavaScript and TypeScript, regex literals are found with the TypeScript parser, so a file with a syntax error is skipped. In the other languages the extension finds patterns passed to the usual regex functions, such as `re.compile`, `preg_match` or `regexp.MustCompile`; patterns assembled from several strings are skipped. Files over 256 KiB are skipped.

## Build and install

From a clone of the project:

```sh
npm --prefix integrations ci --ignore-scripts
node scripts/package-vscode.js
code --install-extension artifacts/regex-for-humans-0.2.0.vsix
```
