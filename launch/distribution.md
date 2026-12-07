# Where to share Regex For Humans

Use the [launch checklist](README.md) before sharing. Publish in waves. If a reader reports a faulty interpretation, fix that example and rerun the corpus before the next wave. The examples below use synthetic data.

## Week 1 · A working reader

Use the [Show HN briefing](show-hn.md) for your own post. Keep that thread separate from the social clips.

For r/webdev, use the Showoff Saturday flair and discuss the implementation. A suitable technical draft follows the bug from `/^\d{4}$/` to the new parser path. Include the commit that removed the blanket Unicode-flag check, the `/^.$/` emoji example, and the 42 editable round trips. Ask which native result the corpus should compare next. Avoid a link-only clip. [Moderator guidance, 6 December 2026](https://www.reddit.com/r/webdev/comments/1ydvssf/removed/)

The r/javascript, r/regex and r/learnprogramming public rules pages did not expose their current rule text during review. Leave them off this wave. Check for an explicitly allowed showcase or resource thread before preparing a submission there. The best topics would be the native round-trip tests, patterns that the reader cannot explain, and the cheat sheet respectively.

## Week 2 · Technical articles and personal feeds

Use the actual [landscape](demo-landscape.mp4) or [vertical](demo-vertical.mp4) clip. The video description can read “A decimal regex accepts 12x34. The reader points out the wildcard. Editing it to a literal dot rejects 12x34 and accepts 12.34.”

| Channel | Draft to review |
| --- | --- |
| X | This JavaScript regex accepts `12x34` as a price. The dot explains why. Paste yours into the reader and test the input you expect it to reject. [Authenticity rules](https://help.x.com/en/rules-and-policies/authenticity) |
| Bluesky | The useful test for a decimal regex is `12x34`. I built Regex For Humans to show which part of the pattern made that match. [Community guidelines](https://bsky.social/about/support/community-guidelines) |
| Mastodon | I keep a negative example beside every validation regex. This 22-second clip shows the one that catches an unescaped dot. #JavaScript #Regex. Check your instance's rules first. |
| LinkedIn | When I review a generated regex, I try one input it should reject. Here is how `12x34` revealed a bug in a decimal validator. [Community policies](https://www.linkedin.com/legal/professional-community-policies) |
| DEV | Start with the [100-task story](articles/everyday-regexes.md). Include the two-line Unicode example and your own account of what broke. Use the actual AI disclosure setting that matches the final text. [Article policy](https://dev.to/guidelines-for-ai-assisted-articles-on-dev) · [AI disclosure](https://dev.to/devteam/introducing-ai-disclosure-on-dev-tools-for-nuance-clarity-and-better-feeds-34mk) |
| Hashnode | Use the [equivalence article](articles/regex-equivalence.md). Keep the runnable cursor example and include disclosure for any material AI assistance. [Code of conduct](https://hashnode.com/code-of-conduct) |
| Lobsters | Consider the automata article once it is published. A member can submit a technical discussion if they are eligible. Lobbying for a post would cut against the site's participation rules. [Self-promotion and invitation policy](https://lobste.rs/about#guidelines) |

Append the [reader link](https://othmaneblial.github.io/Regex-For-Humans/#playground) to the short social drafts. Add descriptive video text wherever the uploader supports it.

### En français · DEV #french

**Pourquoi ma regex de prix accepte `12x34`**

Dans `/^\d+.\d{2}$/`, le point accepte le `x` de `12x34`. J’ai collé cette expression JavaScript dans Regex For Humans pour lire chaque fragment. Dans l’éditeur, j’ai remplacé « any character » par `"."`. Le premier exemple échoue et `12.34` passe. Gardez ces deux cas dans vos tests si vous attendez exactement deux décimales. [Étiquette #french](https://dev.to/t/french) · [Documentation en français](../docs/i18n/README.fr.md)

### بالعربية · DEV

**لماذا يقبل تعبير السعر النص `12x34`؟**

في التعبير `/^\d+.\d{2}$/`، تطابق النقطة الحرف `x` بين الأرقام. الصق التعبير في Regex For Humans لترى وظيفة كل جزء. غيّر القاعدة `any character` إلى `"."` ثم جرّب المثالين. يفشل الاختبار مع `12x34` وينجح مع `12.34`. احتفظ بالمثالين عند نسخ التعبير إلى مشروعك. [الدليل بالعربية](../docs/i18n/README.ar.md)

Review the French and Arabic wording before publication. Keep the inline JavaScript left-to-right in the publishing editor.

## Week 3 · Listings and editorial coverage

**Product Hunt.** Use the live reader URL, the project name, the social preview as a gallery image and the demonstration as the clip. Suggested tagline “Read a JavaScript regex in plain English”. Description “Paste a JavaScript regular expression, see what its fragments do, and run it against your examples. Open supported patterns as editable rules, then check what changed before copying the regex back.” Use your personal account and ask readers to try the example. [Launch requirements](https://help.producthunt.com/en/articles/17734646-8-launch-faq-and-myths) · [Promotion policy](https://help.producthunt.com/en/articles/17734384-5-how-to-promote-your-launch-and-what-to-avoid)

**JavaScript Weekly, Node Weekly, Frontend Focus.** The relevant angle is the browser reader for JavaScript Weekly, the command-line reader for Node Weekly, and the cheat sheet for Frontend Focus. Use the official contact link of the applicable newsletter. Suggested two-sentence pitch “Regex For Humans reads a JavaScript regex in plain English with the original flags and tests it on your examples. The round-trip write-up shows where adding Unicode mode changes the result, with a runnable two-line emoji example.” [JavaScript Weekly](https://javascriptweekly.com/) · [Node Weekly](https://nodeweekly.com/) · [Frontend Focus](https://frontendfoc.us/)

**awesome-regex.** Prepare one alphabetical entry in its relevant tools section: `[Regex For Humans](https://github.com/OthmaneBlial/Regex-For-Humans) - Read JavaScript regexes in plain English and test them on examples.` Make a separate pull request for this entry using commit message `Add Regex For Humans`. [Contribution rules](https://github.com/aloisdg/awesome-regex/blob/master/CONTRIBUTING.md)

## GitHub Discussion prompt

**Show us the worst regex in your codebase**

Can you share a short pattern you had to read twice? Tell us what it was supposed to match and give one input that surprised you. Please replace internal names and personal information with invented examples. We can turn clear, reproducible cases into tests. Ask the author before featuring their example outside the thread.
