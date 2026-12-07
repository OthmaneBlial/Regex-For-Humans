# Regex For Humans for VS Code

Hover over a regex literal in JavaScript, TypeScript, JSX or TSX to see what the pattern means, piece by piece. Structural warnings appear when the pattern can be translated and the analyzer finds a concern. Open the link in the hover to keep reading in the workshop.

To copy a translation, select the regex or place the cursor inside the literal. Run **Regex For Humans: Copy Regex as English Rules** from the Command Palette. The notification lists any flags you need to keep when compiling the copied rules.

The extension parses and reads code locally. It skips files with syntax errors or over 256 KiB. It can read some JavaScript regexes that cannot be translated into editable rules. The workshop opens in your browser when you choose the link.

## Build and install

Run these commands from a clone of the project:

```sh
npm --prefix integrations ci --ignore-scripts
node scripts/package-vscode.js
code --install-extension artifacts/regex-for-humans-0.1.0.vsix
```

Open a JavaScript file with `/^[A-Z]{2}-\d{4}$/` and hover over the literal. Try the copy command with the cursor inside it. The clipboard should contain `start`, `2 uppercase letter`, `"-"`, `4 digit` and `end` on separate lines.
