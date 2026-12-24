<div dir="rtl" lang="ar">

<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**الصق التعبير المنتظم واقرأ معناه**<br>
اعرف ما الذي يطابقه، والخطأ الذي يخفيه، والنص الذي يجعله يتوقف.

**[الصق تعبيرك ←](https://othmaneblial.github.io/Regex-For-Humans/)**

[الورشة](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 وصفة](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [ورقة مرجعية](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>يدعم JavaScript وPython وPHP وGo وJava وC# وRuby وRust. بلا ذكاء اصطناعي ولا حساب ولا تتبع. يبقى نمطك على جهازك.</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · **العربية** · [اردو](README.ur.md)

</div>

## اكتشف الخطأ الذي يخفيه

يبدو أن النمط <code dir="ltr">^https://app.example&#92;.com$</code> يسمح بعنوان واحد فقط. لكنه يسمح أيضًا بـ <code dir="ltr">https://app-example.com</code>، لأن النقطة الأولى بلا شرطة مائلة عكسية فتعني «أي حرف».

يحدد القارئ هذه النقطة، ويعرض العنوان الذي تسلل، ويكتب التعبير المصحح. [جرّبه](https://othmaneblial.github.io/Regex-For-Humans/) · [شاهد الفيلم، دقيقة و17 ثانية (بالإنجليزية)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## اقرأ أي نمط

| ما تراه | ما يعنيه |
| --- | --- |
| <code dir="ltr">/^(?=.&#42;&#91;A-Z])(?=.&#42;&#92;d).{8,}$/</code> | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| <code dir="ltr">/^&#92;d{5}(?:-&#92;d{4})?$/</code> | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| <code dir="ltr">/^&#92;s+\|&#92;s+$/g</code> | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| <code dir="ltr">/^#(?:&#91;&#92;da-f]{3}\|&#91;&#92;da-f]{6})$/i</code> | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

الصق النمط، أو <code dir="ltr">/literal/flags</code>، أو سطر الشيفرة كاملًا. يُعرف <code dir="ltr">re.compile(r"(?P&lt;year>&#92;d{4})&#92;Z")</code> على أنه Python ويُقرأ بقواعد Python.

مثال أصعب: يجد <code dir="ltr">/&#92;B(?=(&#92;d{3})+(?!&#92;d))/g</code> مواضع الفواصل، فيصبح <code dir="ltr">1234567</code> هو <code dir="ltr">1,234,567</code>.

## اعثر على النص الذي يوقفه

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

<div dir="ltr" align="left">

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

</div>

لا يخمن من شكل النمط. بل يبني نصًا ويشغّل التعبير عليه ضمن مهلة محددة ثم يعرض لك هذا النص. وإن أمكنه كتابة صيغة أسرع، يتحقق أولًا من أن الصيغتين تجدان الشيء نفسه.

## أعطه لوكيل البرمجة

يكتب Claude Code وCodex وCursor تعابير تبدو صحيحة. دعها تتحقق أولًا:

<div dir="ltr" align="left">

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

</div>

تحصل على ثلاث أدوات: شرح تعبير، وتجربته على نصوص، ومقارنة تعبيرين. يعمل الخادم على حاسوبك ولا يتصل بالشبكة. [الإعداد لـ Codex وCursor وغيرهما](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## اكتب تعبيرًا بالكلمات

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>انسخ هذا المثال</b></summary>

<div dir="ltr" align="left">

```text
start "INV-"
between 2 and 6 digits
end
```

</div>

<div dir="ltr" align="left">

```js
/^INV-\d{2,6}$/u
```

</div>

يطابق <code dir="ltr">INV-12</code> و<code dir="ltr">INV-123456</code>. ويرفض <code dir="ltr">INV-1</code> و<code dir="ltr">INV-1234567</code>.

غيّر <code dir="ltr">between 2 and 6 digits</code> إلى <code dir="ltr">between 4 and 6 digits</code>، فيحتوي التعبير الجديد على <code dir="ltr">&#92;d{4,6}</code>. [افتح وصفة الفاتورة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>أعد التعبير إلى قواعد</b></summary>

<div dir="ltr" align="left">

```js
import { regexToRules } from 'regex-for-humans';

regexToRules(/^[A-Z]{2}-\d{4}$/u).rules;
```

</div>

<div dir="ltr" align="left">

```text
start
2 uppercase letter
"-"
4 digit
end
```

</div>

</details>

<details>
<summary><b>سمِّ الأجزاء التي تريد حفظها</b></summary>

يتحقق هذا من شكل التاريخ ويسمي حقوله. أما وصفة التقويم فتتحقق من المدى أيضًا.

<div dir="ltr" align="left">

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

</div>

<div dir="ltr" align="left">

```js
toRegExp(compile(rules)).exec('2026-10-10').groups;
// { year: '2026', month: '10', day: '10' }
```

</div>

</details>

<details>
<summary><b>الكلمات في لمحة</b></summary>

| ما تكتبه | ما تحصل عليه |
| --- | --- |
| <code dir="ltr">start</code> · <code dir="ltr">end</code> | <code dir="ltr">^</code> · <code dir="ltr">$</code> |
| <code dir="ltr">3 digits</code> · <code dir="ltr">digits</code> | <code dir="ltr">&#92;d{3}</code> · <code dir="ltr">&#92;d+</code> |
| <code dir="ltr">between 2 and 4 letters</code> | <code dir="ltr">&#91;A-Za-z]{2,4}</code> |
| <code dir="ltr">optional "-"</code> | <code dir="ltr">-?</code> |
| <code dir="ltr">one of: a, b</code> | <code dir="ltr">&#91;ab]</code> |
| <code dir="ltr">either { "INFO" "WARN" }</code> | <code dir="ltr">(?:INFO\|WARN)</code> |
| <code dir="ltr">capture "id" { … }</code> | <code dir="ltr">(?&lt;id>…)</code> |
| <code dir="ltr">not followed by { "x" }</code> | <code dir="ltr">(?!x)</code> |

ضع كل قاعدة داخل الكتلة في سطر مستقل. [كل الكلمات والخيارات](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## استخدمه حيث تصادف التعابير

<div dir="ltr" align="left">

```sh
npm install regex-for-humans
```

</div>

<div dir="ltr" align="left">

```js
import { compile, read, toRegExp } from 'regex-for-humans';

read(String.raw`^\d+$`).summary;
// The whole text must be one or more digits.
read(String.raw`^\d+$`, { flavor: 'ruby' }).summary;
// Finds a whole line of: one or more digits.

toRegExp(compile('start\n3 digits\nend')).test('123');
// true
```

</div>

| المكان | ما تحصل عليه |
| --- | --- |
| **[المتصفح](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | القراءة والاختبار والاستبدال والاستخراج والمقارنة والرسم والتصدير إلى تسع لغات |
| **[الطرفية](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | <code dir="ltr">npx regex-for-humans</code> مع نمط، ومع نص إن أردت |
| **[وكلاء البرمجة](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | خادم MCP محلي |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | مرّر المؤشر فوق تعبير في ثماني لغات لتقرأه (يُبنى من المصدر حاليًا) |
| **[طلبات السحب](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | إجراء يشرح كل تعبير تغيّر وينبه إلى البطيء منها |
| **[JavaScript وTypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | مكتبة ESM لـ Node.js 22 أو أحدث، بلا اعتماديات |

## ابدأ من وصفة مختبرة

| الوصفة | ما تتحقق منه |
| --- | --- |
| [تاريخ التقويم](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | مدى الشهر واليوم مع حقول مسماة |
| [عنوان IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | أربعة حقول من 0 إلى 255 بلا أصفار بادئة |
| [الوقت بنظام 24 ساعة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | من <code dir="ltr">00:00</code> إلى <code dir="ltr">23:59</code> |
| [الإصدار الدلالي](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | الإصدار وما قبل الإصدار والبناء |
| [حقول السجل](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | المستوى والرمز بأسماء |
| [كلمة مكررة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | كلمة تتبعها الكلمة نفسها |

تأتي كل وصفة بنصوص مقبولة ونصوص مرفوضة، وتذكر ما لا تتحقق منه. وتضيف أربعة أمثلة طويلة **35 حالة مقبولة أو مرفوضة**. [كل الوصفات الستين](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [أمثلة طويلة](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## ما لا يستطيع إخبارك به

- **عبارة «لم يُعثر على نص بطيء» ليست برهانًا.** تعني فقط أن النصوص التي بناها قُرئت هنا بسرعة كافية.
- **تعمل الاختبارات في JavaScript.** للغات السبع الأخرى يشغّل نمطًا مكافئًا ويذكر ذلك. وإن تعذر تشغيل النمط في JavaScript تبقى لك القراءة.
- **لا يعرف ما الذي قصدته.** يخبرك بما يفعله التعبير، وأنت تقرر إن كان صحيحًا.

[مقارنة منصفة مع Regex101](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [التوافق](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [نموذج الأمان](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**هل شرح لك تعبيرًا كنت عالقًا فيه؟ [اترك نجمة](https://github.com/OthmaneBlial/Regex-For-Humans) ليجده غيرك.**

[المساهمة](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [سجل التغييرات](../../CHANGELOG.md) · [الأمان](../../SECURITY.md) · [MIT](../../LICENSE)

</div>

</div>
