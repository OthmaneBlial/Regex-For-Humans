<div dir="rtl" lang="ur">

<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**ریجیکس پیسٹ کریں اور پڑھیں کہ وہ کیا کہتا ہے**<br>
دیکھیں کہ وہ کیا ملاتا ہے، کون سی غلطی چھپاتا ہے اور کون سا متن اسے روک دیتا ہے۔

**[اپنا ریجیکس پیسٹ کریں ←](https://othmaneblial.github.io/Regex-For-Humans/)**

[ورکشاپ](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 ترکیبیں](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [چیٹ شیٹ](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>JavaScript، Python، PHP، Go، Java، C#، Ruby اور Rust کے لیے۔ نہ AI، نہ اکاؤنٹ، نہ ٹریکنگ۔ آپ کا پیٹرن آپ کے آلے پر ہی رہتا ہے۔</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · **اردو**

</div>

## چھپی ہوئی غلطی دیکھیں

پیٹرن <code dir="ltr">^https://app.example&#92;.com$</code> بظاہر ایک ہی پتے کو آنے دیتا ہے۔ یہ <code dir="ltr">https://app-example.com</code> کو بھی آنے دیتا ہے، کیونکہ پہلے نقطے کے آگے بیک سلیش نہیں اور اس کا مطلب ”کوئی بھی حرف“ ہے۔

ریڈر اس نقطے کو نشان زد کرتا ہے، نکل جانے والا پتہ دکھاتا ہے اور درست ریجیکس لکھتا ہے۔ [آزمائیں](https://othmaneblial.github.io/Regex-For-Humans/) · [فلم دیکھیں، 1 منٹ 17 سیکنڈ (انگریزی)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## کوئی بھی پیٹرن پڑھیں

| آپ دیکھتے ہیں | مطلب |
| --- | --- |
| <code dir="ltr">/^(?=.&#42;&#91;A-Z])(?=.&#42;&#92;d).{8,}$/</code> | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| <code dir="ltr">/^&#92;d{5}(?:-&#92;d{4})?$/</code> | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| <code dir="ltr">/^&#92;s+\|&#92;s+$/g</code> | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| <code dir="ltr">/^#(?:&#91;&#92;da-f]{3}\|&#91;&#92;da-f]{6})$/i</code> | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

پیٹرن، <code dir="ltr">/literal/flags</code> یا کوڈ کی پوری سطر پیسٹ کریں۔ <code dir="ltr">re.compile(r"(?P&lt;year>&#92;d{4})&#92;Z")</code> کو Python سمجھا جاتا ہے اور Python کے اصولوں سے پڑھا جاتا ہے۔

ایک مشکل مثال: <code dir="ltr">/&#92;B(?=(&#92;d{3})+(?!&#92;d))/g</code> بتاتا ہے کہ کاما کہاں آئیں گے، اور <code dir="ltr">1234567</code> بن جاتا ہے <code dir="ltr">1,234,567</code>۔

## وہ متن ڈھونڈیں جو اسے روک دیتا ہے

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

یہ پیٹرن کی شکل سے اندازہ نہیں لگاتا۔ یہ ایک متن بناتا ہے، وقت کی حد کے ساتھ اس پر ریجیکس چلاتا ہے اور وہی متن آپ کو دکھاتا ہے۔ اگر تیز صورت لکھ سکے تو پہلے جانچتا ہے کہ دونوں ایک ہی چیز ڈھونڈتے ہیں۔

## اپنے کوڈنگ ایجنٹ کو دیں

Claude Code، Codex اور Cursor ایسے ریجیکس لکھتے ہیں جو درست لگتے ہیں۔ انہیں پہلے جانچنے دیں:

<div dir="ltr" align="left">

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

</div>

انہیں تین ٹول ملتے ہیں: ریجیکس سمجھانا، اسے متن پر آزمانا اور دو کا موازنہ کرنا۔ سرور آپ کے کمپیوٹر پر چلتا ہے اور نیٹ ورک استعمال نہیں کرتا۔ [Codex، Cursor اور دیگر کے لیے سیٹ اپ](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## الفاظ سے ریجیکس لکھیں

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>یہ مثال کاپی کریں</b></summary>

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

<code dir="ltr">INV-12</code> اور <code dir="ltr">INV-123456</code> ملتے ہیں۔ <code dir="ltr">INV-1</code> اور <code dir="ltr">INV-1234567</code> نہیں ملتے۔

<code dir="ltr">between 2 and 6 digits</code> کو <code dir="ltr">between 4 and 6 digits</code> سے بدلیں۔ نئے ریجیکس میں <code dir="ltr">&#92;d{4,6}</code> ہوگا۔ [انوائس کی ترکیب کھولیں](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>ریجیکس کو واپس قواعد میں بدلیں</b></summary>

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
<summary><b>جو حصے رکھنے ہیں انہیں نام دیں</b></summary>

یہ تاریخ کی شکل جانچتا ہے اور اس کے حصوں کو نام دیتا ہے۔ کیلنڈر کی ترکیب حدیں بھی جانچتی ہے۔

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
<summary><b>الفاظ ایک نظر میں</b></summary>

| آپ لکھتے ہیں | آپ کو ملتا ہے |
| --- | --- |
| <code dir="ltr">start</code> · <code dir="ltr">end</code> | <code dir="ltr">^</code> · <code dir="ltr">$</code> |
| <code dir="ltr">3 digits</code> · <code dir="ltr">digits</code> | <code dir="ltr">&#92;d{3}</code> · <code dir="ltr">&#92;d+</code> |
| <code dir="ltr">between 2 and 4 letters</code> | <code dir="ltr">&#91;A-Za-z]{2,4}</code> |
| <code dir="ltr">optional "-"</code> | <code dir="ltr">-?</code> |
| <code dir="ltr">one of: a, b</code> | <code dir="ltr">&#91;ab]</code> |
| <code dir="ltr">either { "INFO" "WARN" }</code> | <code dir="ltr">(?:INFO\|WARN)</code> |
| <code dir="ltr">capture "id" { … }</code> | <code dir="ltr">(?&lt;id>…)</code> |
| <code dir="ltr">not followed by { "x" }</code> | <code dir="ltr">(?!x)</code> |

بلاک کا ہر قاعدہ الگ سطر میں لکھیں۔ [تمام الفاظ اور فلیگ](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## جہاں ریجیکس ملے وہیں استعمال کریں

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

| کہاں | کیا ملتا ہے |
| --- | --- |
| **[براؤزر](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | پڑھنا، جانچنا، بدلنا، نکالنا، موازنہ، خاکہ اور نو زبانوں میں برآمد |
| **[ٹرمینل](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | <code dir="ltr">npx regex-for-humans</code> کے ساتھ پیٹرن، اور چاہیں تو ایک متن |
| **[کوڈنگ ایجنٹ](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | مقامی MCP سرور |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | آٹھ زبانوں میں ریجیکس پر کرسر رکھ کر پڑھیں (فی الحال سورس سے بنانا ہوگا) |
| **[پل ریکویسٹ](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | ایک ایکشن جو ہر بدلے ریجیکس کو سمجھاتا ہے اور سست ریجیکس بتاتا ہے |
| **[JavaScript اور TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Node.js 22 یا نئے کے لیے ESM لائبریری، بغیر انحصار کے |

## جانچی ہوئی ترکیب سے شروع کریں

| ترکیب | کیا جانچتی ہے |
| --- | --- |
| [کیلنڈر کی تاریخ](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | مہینے اور دن کی حدیں، نام والے حصے |
| [IPv4 پتہ](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 0 سے 255 تک چار حصے، شروع میں صفر نہیں |
| [24 گھنٹے کا وقت](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | <code dir="ltr">00:00</code> سے <code dir="ltr">23:59</code> تک |
| [سیمینٹک ورژن](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | ورژن، پری ریلیز اور بلڈ |
| [لاگ کے حصے](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | نام کے ساتھ درجہ اور کوڈ |
| [دہرایا گیا لفظ](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | ایک لفظ کے بعد وہی لفظ |

ہر ترکیب کے ساتھ ملنے اور نہ ملنے والے متن آتے ہیں، اور یہ بھی کہ وہ کیا نہیں جانچتی۔ چار لمبی مثالیں **35 قبول یا مسترد صورتیں** شامل کرتی ہیں۔ [تمام 60 ترکیبیں](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [لمبی مثالیں](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## یہ آپ کو کیا نہیں بتا سکتا

- **”کوئی سست متن نہیں ملا“ ثبوت نہیں۔** اس کا مطلب صرف یہ ہے کہ بنائے گئے متن یہاں کافی تیزی سے پڑھے گئے۔
- **جانچ JavaScript میں چلتی ہے۔** باقی سات زبانوں کے لیے یہ مساوی پیٹرن چلاتا ہے اور یہ بتا بھی دیتا ہے۔ اگر JavaScript پیٹرن نہ چلا سکے تب بھی مطلب پڑھا جا سکتا ہے۔
- **اسے نہیں معلوم کہ آپ کیا چاہتے تھے۔** یہ بتاتا ہے کہ ریجیکس کیا کرتا ہے۔ درست ہے یا نہیں، فیصلہ آپ کا ہے۔

[Regex101 سے منصفانہ موازنہ](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [مطابقت](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [سیکیورٹی ماڈل](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**کیا اس نے وہ ریجیکس سمجھایا جس پر آپ اٹکے تھے؟ [ایک ستارہ دیں](https://github.com/OthmaneBlial/Regex-For-Humans) تاکہ دوسرے بھی اسے ڈھونڈ سکیں۔**

[حصہ لیں](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [تبدیلیاں](../../CHANGELOG.md) · [سیکیورٹی](../../SECURITY.md) · [MIT](../../LICENSE)

</div>

</div>
