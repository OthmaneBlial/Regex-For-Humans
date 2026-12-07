# Contributing

Use Node.js 22 or newer and npm. Clone the repository and run the local checks.

```sh
git clone https://github.com/OthmaneBlial/Regex-For-Humans.git
cd Regex-For-Humans
npm ci
npm run check
npm test
```

With Google Chrome installed, run the full gate from the project root.

```sh
npm exec -- playwright install firefox webkit
npm run verify
```

To use Playwright Chromium in place of Chrome, run these instead.

```sh
npm exec -- playwright install chromium firefox webkit
CI=1 npm run verify
```

- `src/` contains the rule parser, compiler, reverse translator and reader. See the [language reference](docs/LANGUAGE.md).
- `web/`, `site/` and `bin/` contain the workshop, homepage and CLI.
- `test/fixtures/product-scenarios.json` contains the shared recipes and examples. See the [testing guide](docs/TESTING.md) for individual commands.

Include a matching case and a near miss with a rule or recipe change. Please use synthetic examples. Report vulnerabilities through the private form in [SECURITY.md](SECURITY.md).
