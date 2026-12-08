<div dir="rtl" lang="ar">

# Regex For Humans

اقرأ تعبير JavaScript المنتظم بإنجليزية بسيطة. اعرف الجزء الذي يطابق نصك، ثم عدّل النمط بتغيير كلمات القواعد.

<div dir="ltr" align="left">

```text
/^(?=.*[A-Z])(?=.*\d).{8,}$/
The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit.

/^\d{5}(?:-\d{4})?$/
The whole text must be 5 digits, then optionally ("-", then 4 digits).

/^\s+|\s+$/g
Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text.

/^#(?:[\da-f]{3}|[\da-f]{6})$/i
The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case.
```

</div>

[جرّب الورشة](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [الموقع](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [الصياغة](../LANGUAGE.md)

## اكتشف الخطأ الخفي

يطابق نمط السعر <code dir="ltr">12x34</code>. اجعل النقطة حرفية حتى يتطلب النمط فاصلة عشرية فعلية.

[![تقبل النقطة غير المسبوقة بشرطة مائلة عكسية 12x34. عند اشتراط نقطة عشرية حرفية لا يتطابق هذا المثال.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

<div dir="ltr" align="left">

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

</div>

يطابق النمط النص كاملًا عندما يتألف من حرفين كبيرين من ASCII ثم شرطة وأربعة أرقام.

<div dir="ltr" align="left">

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · **العربية** · [اردو](README.ur.md)

</div>

## اقرأ التعبير عكسيًا

ورثت نمطًا لا يقرؤه أحد؟ تحوّل <code dir="ltr">regexToRules</code> التعبير المدعوم إلى قواعد قابلة للتعديل، وتُترجم هذه القواعد مرة أخرى إلى التعبير نفسه.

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

تحافظ قراءة التعبير في نسخة المصدر الحالية على الرايات الأصلية. قد تختلف القواعد القابلة للتعديل عند غياب راية Unicode، ويعرض المحرر تنبيهًا بذلك.

## اكتب القواعد، واحصل على التعبير

يبدأ معرّف الفاتورة بـ <code dir="ltr">INV-</code> ويتبعه من رقمين إلى ستة أرقام من ASCII.

<!-- example:invoice -->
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

يطابق <code dir="ltr">INV-12</code> و<code dir="ltr">INV-123456</code> ويرفض <code dir="ltr">INV-1</code> و<code dir="ltr">INV-1234567</code>. استبدل <code dir="ltr">between 2 and 6 digits</code> بـ <code dir="ltr">between 4 and 6 digits</code> لترى كيف يتغيّر التعبير والنتائج. [افتح مثال رقم الفاتورة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## افهم سبب فشل المطابقة

جرّب <code dir="ltr">INV-1</code>. تتطابق البادئة، لكن الرقم الثاني مفقود. تعرض الورشة موضع توقف المطابقة حين يمكنها التحقق منه.

## التثبيت

<div dir="ltr" align="left">

```sh
npm install regex-for-humans
```

</div>

<div dir="ltr" align="left">

```js
import { compile, toRegExp } from 'regex-for-humans';

const result = compile('start\n3 digits\nend');
console.log(result.source);                 // ^\d{3}$
console.log(toRegExp(result).test('123'));  // true
```

</div>

<div dir="ltr" align="left">

```sh
printf 'start "ABC"\n3 digits\nend\n' | npx --yes regex-for-humans --explain
```

</div>

يتطلب Node.js 22+، دون اعتماديات وقت التشغيل، بصيغة ESM مع تعريفات TypeScript. تشترك المكتبة و[سطر الأوامر](../CLI.md) والورشة في مترجم واحد. [الورشة](https://othmaneblial.github.io/Regex-For-Humans/workshop/) لا تحتاج إلى تثبيت.

## سمِّ ما تلتقطه

<!-- captures:date -->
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

الالتقاطات مجموعات JavaScript أصلية. اكتب <code dir="ltr">same as capture "year"</code> لتطلب النص نفسه مرة أخرى.

## المفردات في لمحة

| اكتب | تحصل على |
| --- | --- |
| <code dir="ltr">start</code> · <code dir="ltr">end</code> | <code dir="ltr">^</code> · <code dir="ltr">$</code> |
| <code dir="ltr">3 digits</code> · <code dir="ltr">digits</code> | <code dir="ltr">\d{3}</code> · <code dir="ltr">\d+</code> |
| <code dir="ltr">between 2 and 4 letters</code> | <code dir="ltr">[A-Za-z]{2,4}</code> |
| <code dir="ltr">optional "-"</code> | <code dir="ltr">-?</code> |
| <code dir="ltr">one of: a, b</code> | <code dir="ltr">[ab]</code> |
| <code dir="ltr">either { "INFO" "WARN" }</code> | <code dir="ltr">(?:INFO&#124;WARN)</code> |
| <code dir="ltr">capture "id" { … }</code> | <code dir="ltr">(?&lt;id&gt;…)</code> |
| <code dir="ltr">not followed by { "x" }</code> | <code dir="ltr">(?!x)</code> |

تضم الكتل مثل <code dir="ltr">either { … }</code> قاعدة واحدة في كل سطر بين القوسين. يشرح [دليل اللغة](../LANGUAGE.md) كل قاعدة وعلامة وفئة Unicode وتأكيد وحدّ.

## وصفات جاهزة للفتح

| الوصفة | ما تتحقق منه |
| --- | --- |
| [التحقق من تاريخ تقويمي](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | الشهر 01–12 واليوم 01–31، ملتقطة باسم السنة والشهر واليوم |
| [التحقق من عنوان IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | أربعة أعداد من 0 إلى 255 دون أصفار بادئة |
| [التحقق من وقت بنظام 24 ساعة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | من <code dir="ltr">00:00</code> إلى <code dir="ltr">23:59</code> |
| [التحقق من صياغة SemVer 2.0](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | الجزء الأساسي والإصدار التمهيدي وبيانات البناء |
| [استخراج حقول مسماة من سجل](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | المستوى والرمز باسميهما |
| [مطابقة كلمة مكررة](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | كلمة ثم الكلمة نفسها |

تأتي كل وصفة بأمثلة يجب أن تطابق وأخرى يجب ألا تطابق، وبملاحظة عمّا لا تتحقق منه. راجع [كل الوصفات](../RECIPES.md) وأربعة [أمثلة معقدة](../COMPLEX-EXAMPLES.md) فيها **35 حالة مقبولة أو مرفوضة**.

## لماذا يمكنك الوثوق بالناتج

- **حتمي.** محلل لا نموذج: القواعد نفسها تعطي التعبير نفسه دائمًا. لا ذكاء اصطناعي ولا شبكة ولا قياس عن بُعد.
- **أصلي.** الناتج <code dir="ltr">RegExp</code> عادي، ولا يعمل وقت المطابقة إلا المحرك. وتُقارن [عمليات التصدير](../LANGUAGE.md#engine-exports) إلى Python وRust وGo وJava وC# وPHP وRuby بتلك المحركات نفسها.
- **صريح بشأن الحدود.** تذكر الوصفات ما لا تتحقق منه. تشغّل الورشة أمثلتك في worker محدود الوقت، والتعبير المنسوخ يحتاج إلى ضماناته الخاصة ([نموذج الأمان](../SECURITY_MODEL.md)).
- **مُختبَر.** تعيد مجموعة الاختبارات ترجمة كل وصفة وكل مثال في هذا الملف ([الاختبارات](../TESTING.md)).

[البنية](../ARCHITECTURE.md) · [التوافق](../COMPATIBILITY.md) · [المساهمة](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [سجل التغييرات](../../CHANGELOG.md) · [الأمان](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

إن وفّرت عليك قاعدة هنا بعض التحديق، فنجمة ⭐ تساعد مطورين آخرين على إيجاد المشروع.

</div>

</div>
