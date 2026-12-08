# Regex For Humans launch kit

- [Silent landscape demo](demo-landscape.mp4) · [Silent vertical demo](demo-vertical.mp4) · [Six-second GIF](reader-demo.gif)
- [Show HN briefing](show-hn.md) · [Community drafts and schedule](distribution.md)
- [Everyday 100 article](articles/everyday-regexes.md) · [AI regex article](articles/what-your-ai-regex-accepts.md) · [Equivalence article](articles/regex-equivalence.md)
- [Good first issue drafts](issues.md) · [Domain options](domains.md) · [GitHub social preview](github-social-preview.png)

The recordings use the rebuilt reader. A price regex accepts `12x34`. Choose **Require a decimal point** and the same input fails. The final test matches `12.34`, and the copy button returns the edited pattern.

The demo uses the actual browser product and real clipboard output. The example is synthetic. The [release record](../docs/DISTRIBUTION.md) distinguishes the tested candidate from the public package.

## Needs Othmane

1. **Publish the verified npm archive.** The release gate and public site checks passed. The retained archive is `artifacts/release-0.1.0-price-reader/regex-for-humans-0.1.0.tgz` in the project workspace. From the project root, run the command below while signed in as the npm package owner. [npm publish documentation](https://docs.npmjs.com/cli/publish/)
2. **Check the npm result before sharing.** From a new directory, confirm npm lists 0.1.0 and run the reading commands below. The first should explain four ASCII digits across the entire input. The second should describe the repeated dash and letters and match `red-blue`.
3. **Run three first-use sessions.** Time how long each newcomer takes to explain a pasted regex and copy a tested pattern. The prompts and success criteria are in the [first-use protocol](../docs/USABILITY-STUDY.md). Use the sessions to decide whether to fix anything before launch.
4. **Update the repo and editor listing.** Upload the social preview under [repository settings](https://github.com/OthmaneBlial/Regex-For-Humans/settings) → **Social preview**. Use **Settings → General → Features → Discussions** to enable the discussion if you want to host it. The [Actions settings](https://github.com/OthmaneBlial/Regex-For-Humans/settings/actions) control source CI. The VS Code artifact is `artifacts/release-0.1.0-price-reader/regex-for-humans-0.1.0.vsix`. Once signed in as publisher `othmaneblial`, upload it in the [Marketplace publisher portal](https://marketplace.visualstudio.com/manage) or use the command below.
5. **Choose a launch day you can spend with readers.** Write Show HN in your own words. Use the other drafts in later waves after reviewing the copy, technical examples and platform rules. Open the first issues individually from the [issue drafts](issues.md). The [Contributing guide](../CONTRIBUTING.md) covers setup.

```sh
npm publish ./artifacts/release-0.1.0-price-reader/regex-for-humans-0.1.0.tgz --tag latest
```

```sh
cd "$(mktemp -d)"
npm view regex-for-humans@latest version
npx --yes regex-for-humans '/^\d{4}$/'
npx --yes regex-for-humans '/^[a-z]+(?:-[a-z]+)*$/' red-blue
```

```sh
npx --yes @vscode/vsce publish --packagePath ./artifacts/release-0.1.0-price-reader/regex-for-humans-0.1.0.vsix
```
