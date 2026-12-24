<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**regex पेस्ट करें और पढ़ें कि वह क्या कहता है**<br>
देखें कि वह क्या मिलाता है, कौन-सी गलती छिपाता है और कौन-सा टेक्स्ट उसे अटका देता है।

**[अपना regex पेस्ट करें →](https://othmaneblial.github.io/Regex-For-Humans/)**

[वर्कशॉप](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 रेसिपी](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [चीट शीट](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>JavaScript, Python, PHP, Go, Java, C#, Ruby और Rust के लिए। न AI, न खाता, न ट्रैकिंग। आपका पैटर्न आपके डिवाइस पर ही रहता है।</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · **हिन्दी** · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## छिपी हुई गलती देखें

पैटर्न `^https://app.example\.com$` एक ही पते को आने देता दिखता है। वह `https://app-example.com` को भी आने देता है, क्योंकि पहले डॉट के आगे बैकस्लैश नहीं है और उसका मतलब “कोई भी अक्षर” है।

रीडर उस डॉट को दिखाता है, जो पता निकल जाता है उसे बताता है और ठीक किया हुआ regex लिखता है। [आज़माएँ](https://othmaneblial.github.io/Regex-For-Humans/) · [फ़िल्म देखें, 1 मिनट 17 सेकंड (अंग्रेज़ी)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## कोई भी पैटर्न पढ़ें

| आप देखते हैं | मतलब |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

पैटर्न, `/literal/flags` या कोड की पूरी लाइन पेस्ट करें। `re.compile(r"(?P<year>\d{4})\Z")` को Python माना जाता है और Python के नियमों से पढ़ा जाता है।

एक कठिन उदाहरण: `/\B(?=(\d{3})+(?!\d))/g` बताता है कि कॉमा कहाँ लगेंगे, और `1234567` बन जाता है `1,234,567`।

## वह टेक्स्ट खोजें जो उसे अटका देता है

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

यह पैटर्न की शक्ल से अंदाज़ा नहीं लगाता। यह एक टेक्स्ट बनाता है, समय-सीमा के साथ उस पर regex चलाता है और वही टेक्स्ट आपको दिखाता है। अगर तेज़ रूप लिख सकता है, तो पहले जाँचता है कि दोनों एक ही चीज़ खोजते हैं।

## अपने कोडिंग एजेंट को दें

Claude Code, Codex और Cursor ऐसे regex लिखते हैं जो सही लगते हैं। उन्हें पहले जाँचने दें:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

उन्हें तीन टूल मिलते हैं: regex समझाना, उसे टेक्स्ट पर जाँचना और दो regex की तुलना करना। सर्वर आपके कंप्यूटर पर चलता है और नेटवर्क का उपयोग नहीं करता। [Codex, Cursor और दूसरों के लिए सेटअप](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## शब्दों से regex लिखें

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>यह उदाहरण कॉपी करें</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

`INV-12` और `INV-123456` मिलते हैं। `INV-1` और `INV-1234567` नहीं मिलते।

`between 2 and 6 digits` को `between 4 and 6 digits` में बदलें। नए regex में `\d{4,6}` होगा। [इनवॉइस रेसिपी खोलें](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>regex को वापस नियमों में बदलें</b></summary>

```js
import { regexToRules } from 'regex-for-humans';

regexToRules(/^[A-Z]{2}-\d{4}$/u).rules;
```

```text
start
2 uppercase letter
"-"
4 digit
end
```

</details>

<details>
<summary><b>जिन हिस्सों को रखना है उन्हें नाम दें</b></summary>

यह तारीख का रूप जाँचता है और उसके हिस्सों को नाम देता है। कैलेंडर रेसिपी सीमाएँ भी जाँचती है।

```text
start
capture "year" {
  4 digits
}
"-"
capture "month" {
  2 digits
}
"-"
capture "day" {
  2 digits
}
end
```

```js
toRegExp(compile(rules)).exec('2026-10-10').groups;
// { year: '2026', month: '10', day: '10' }
```

</details>

<details>
<summary><b>शब्द एक नज़र में</b></summary>

| आप लिखते हैं | आपको मिलता है |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

ब्लॉक का हर नियम अलग लाइन में लिखें। [सभी शब्द और फ़्लैग](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## जहाँ regex मिले, वहीं इस्तेमाल करें

```sh
npm install regex-for-humans
```

```js
import { compile, read, toRegExp } from 'regex-for-humans';

read(String.raw`^\d+$`).summary;
// The whole text must be one or more digits.
read(String.raw`^\d+$`, { flavor: 'ruby' }).summary;
// Finds a whole line of: one or more digits.

toRegExp(compile('start\n3 digits\nend')).test('123');
// true
```

| कहाँ | क्या मिलता है |
| --- | --- |
| **[ब्राउज़र](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | पढ़ना, जाँचना, बदलना, निकालना, तुलना, चित्र और नौ भाषाओं में एक्सपोर्ट |
| **[टर्मिनल](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` के साथ पैटर्न, और चाहें तो एक टेक्स्ट |
| **[कोडिंग एजेंट](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | लोकल MCP सर्वर |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | आठ भाषाओं में regex पर कर्सर रखकर पढ़ें (अभी सोर्स से बनाना होगा) |
| **[पुल रिक्वेस्ट](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | एक Action जो हर बदले regex को समझाता है और धीमे regex बताता है |
| **[JavaScript और TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Node.js 22 या नए के लिए ESM लाइब्रेरी, बिना डिपेंडेंसी |

## जाँची हुई रेसिपी से शुरू करें

| रेसिपी | क्या जाँचती है |
| --- | --- |
| [कैलेंडर की तारीख](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | महीने और दिन की सीमाएँ, नाम वाले हिस्से |
| [IPv4 पता](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 0 से 255 तक के चार हिस्से, आगे शून्य नहीं |
| [24 घंटे का समय](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` से `23:59` तक |
| [सिमेंटिक वर्ज़न](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | मुख्य, प्री-रिलीज़ और बिल्ड |
| [लॉग के हिस्से](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | नाम के साथ स्तर और कोड |
| [दोहराया शब्द](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | एक शब्द के बाद वही शब्द |

हर रेसिपी में मिलने और न मिलने वाले टेक्स्ट होते हैं, और यह भी लिखा होता है कि वह क्या नहीं जाँचती। चार लंबे उदाहरण **35 स्वीकृत या अस्वीकृत मामले** जोड़ते हैं। [सभी 60 रेसिपी](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [लंबे उदाहरण](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## यह आपको क्या नहीं बता सकता

- **“कोई धीमा टेक्स्ट नहीं मिला” प्रमाण नहीं है।** इसका मतलब बस इतना है कि बनाए गए टेक्स्ट यहाँ तेज़ी से पढ़े गए।
- **जाँच JavaScript में चलती है।** बाकी सात भाषाओं के लिए यह बराबर का पैटर्न चलाता है और यह बताता भी है। अगर JavaScript पैटर्न नहीं चला सकता, तब भी मतलब पढ़ सकते हैं।
- **इसे नहीं पता कि आप क्या चाहते थे।** यह बताता है कि regex क्या करता है। सही है या नहीं, यह आप तय करते हैं।

[Regex101 से निष्पक्ष तुलना](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [संगतता](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [सुरक्षा मॉडल](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**क्या इसने वह regex समझाया जिस पर आप अटके थे? [एक स्टार दें](https://github.com/OthmaneBlial/Regex-For-Humans) ताकि दूसरे भी इसे खोज सकें।**

[योगदान](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [बदलाव](../../CHANGELOG.md) · [सुरक्षा](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
