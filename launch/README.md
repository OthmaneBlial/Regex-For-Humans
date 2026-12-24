# Regex For Humans launch kit

- [30 days, one action a day](30-DAYS.md), with the text, the image, the link and the rules for each site
- [Show HN facts](show-hn.md)
- [The film, 77 seconds](../site/assets/film.mp4) · [Vertical cut with captions](film-vertical.mp4) · [Captions](film.srt) · [14-second GIF](../site/assets/readme/demo.gif)
- [Images](images/), real screens and real output · [GitHub social preview](github-social-preview.png)
- New articles: [one dot](articles/one-dot.md) · [nine engines](articles/nine-engines.md) · [28 letters](articles/twenty-eight-letters.md) · [the first one in French](articles/un-point.md)
- Older articles: [100 everyday tasks](articles/everyday-regexes.md) · [what your AI regex accepts](articles/what-your-ai-regex-accepts.md) · [when two regexes are equal](articles/regex-equivalence.md)
- [Good first issue drafts](issues.md) · [Domain options](domains.md) · [Pull request workflow](regex-review.yml)

The film's voice is synthetic (ElevenLabs). Its product screens and its Python output come from the real tool and a real run. The domain names are examples.

## Needs Othmane

1. **Social preview.** GitHub has no API for it. In [Settings → General → Social preview](https://github.com/OthmaneBlial/Regex-For-Humans/settings), upload `launch/github-social-preview.png`.
2. **VS Code Marketplace.** Create the publisher `othmaneblial` in the [publisher portal](https://marketplace.visualstudio.com/manage) if it doesn't exist, make a token with the Marketplace "Manage" scope, then run the command below. You can also upload the file by hand in the portal.
3. **MCP Registry.** The three commands are on [day 2](30-DAYS.md#day-2--sun-27-dec--official-mcp-registry).
4. **Everything you post.** Nothing has been posted for you.

```sh
npx --yes @vscode/vsce publish --packagePath ./artifacts/release-0.2.0/regex-for-humans-0.2.0.vsix
```
