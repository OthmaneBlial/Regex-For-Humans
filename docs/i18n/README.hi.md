# Regex For Humans

JavaScript regex को सरल अंग्रेज़ी में पढ़ें। देखें कि आपके टेक्स्ट का कौन-सा हिस्सा किस टुकड़े से मिला, फिर शब्द बदलकर पैटर्न संपादित करें।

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

[वर्कशॉप आज़माएँ](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [वेबसाइट](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [सिंटैक्स](../LANGUAGE.md)

## छिपी हुई गलती पकड़ें

कीमत वाला पैटर्न `12x34` का भी मिलान करता है। दशमलव बिंदु को अनिवार्य करने के लिए डॉट को एस्केप करें।

[![बिना एस्केप किया डॉट 12x34 को स्वीकार करता है। शाब्दिक डॉट लगाने पर यह मिलान नहीं होता।](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

पूरी स्ट्रिंग में दो बड़े ASCII अक्षर, एक हाइफ़न और चार अंक होते हैं।

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · **हिन्दी** · [العربية](README.ar.md) · [اردو](README.ur.md)

## regex को वापस पढ़ें

कोई ऐसा पैटर्न मिला जिसे कोई पढ़ नहीं पाता? `regexToRules` समर्थित regex को संपादन-योग्य नियमों में बदलता है, और वे नियम फिर उसी regex में कंपाइल होते हैं।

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

वर्तमान स्रोत का रीडर मूल फ़्लैग बनाए रखता है। Unicode फ़्लैग न होने पर संपादन योग्य नियमों का व्यवहार बदल सकता है और वर्कशॉप इसकी सूचना देती है।

## नियम लिखें, regex पाएँ

इनवॉइस नंबर `INV-` से शुरू होता है और उसके बाद दो से छह ASCII अंक आते हैं।

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

`INV-12` और `INV-123456` का मिलान होता है। `INV-1` और `INV-1234567` का मिलान नहीं होता। `between 2 and 6 digits` की जगह `between 4 and 6 digits` लिखकर पैटर्न और नतीजों में बदलाव देखें। [इनवॉइस का उदाहरण खोलें](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## असफल मिलान समझें

`INV-1` आज़माएँ। शुरुआत मिलती है, लेकिन दूसरा अंक नहीं है। कारण की पुष्टि होने पर वर्कशॉप यह दिखाती है कि मिलान कहाँ रुका।

## इंस्टॉल

```sh
npm install regex-for-humans
```

```js
import { compile, toRegExp } from 'regex-for-humans';

const result = compile('start\n3 digits\nend');
console.log(result.source);                 // ^\d{3}$
console.log(toRegExp(result).test('123'));  // true
```

```sh
printf 'start "ABC"\n3 digits\nend\n' | npx --yes regex-for-humans --explain
```

Node.js 22+, कोई रनटाइम निर्भरता नहीं, TypeScript घोषणाओं के साथ ESM। लाइब्रेरी, [कमांड लाइन](../CLI.md) और वर्कशॉप एक ही कंपाइलर साझा करते हैं। [वर्कशॉप](https://othmaneblial.github.io/Regex-For-Humans/workshop/) को इंस्टॉल की ज़रूरत नहीं।

## जो पकड़ें, उसे नाम दें

<!-- captures:date -->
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

कैप्चर नेटिव JavaScript समूह हैं। वही टेक्स्ट दोबारा माँगने के लिए `same as capture "year"` लिखें।

## शब्दावली एक नज़र में

| यह लिखें | यह पाएँ |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

`either { … }` जैसे ब्लॉक में कोष्ठकों के भीतर हर पंक्ति पर एक नियम होता है। [भाषा गाइड](../LANGUAGE.md) हर नियम, फ़्लैग, Unicode क्लास, lookaround और सीमा बताती है।

## खोलने को तैयार रेसिपी

| रेसिपी | क्या जाँचती है |
| --- | --- |
| [कैलेंडर तारीख़ की पुष्टि](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | महीना 01–12, दिन 01–31, वर्ष, महीना और दिन के रूप में कैप्चर |
| [IPv4 पते की पुष्टि](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 0 से 255 तक की चार संख्याएँ, आगे शून्य नहीं |
| [24-घंटे के समय की पुष्टि](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` से `23:59` तक |
| [SemVer 2.0 सिंटैक्स की पुष्टि](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | कोर, प्री-रिलीज़ और बिल्ड हिस्से |
| [लॉग अंश से नामित फ़ील्ड निकालें](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | स्तर और कोड, नाम से |
| [दोहराया गया शब्द पकड़ें](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | एक शब्द, फिर वही शब्द |

हर रेसिपी में ऐसे उदाहरण हैं जिन्हें मिलना चाहिए और जिन्हें नहीं मिलना चाहिए, और एक नोट कि वह क्या नहीं जाँचती। [सभी रेसिपी](../RECIPES.md) और **35 स्वीकृत या अस्वीकृत मामलों** वाले चार [जटिल उदाहरण](../COMPLEX-EXAMPLES.md) देखें।

## आउटपुट पर भरोसा क्यों करें

- **निर्धारक।** पार्सर, मॉडल नहीं: एक ही नियम हमेशा एक ही regex देते हैं। न AI, न नेटवर्क, न टेलीमेट्री।
- **नेटिव।** आउटपुट एक सामान्य `RegExp` है; मिलान के समय सिर्फ़ इंजन चलता है। Python, Rust, Go, Java, C#, PHP और Ruby के [एक्सपोर्ट](../LANGUAGE.md#engine-exports) उन्हीं इंजनों से मिलाए जाते हैं।
- **सीमाओं के बारे में ईमानदार।** रेसिपी बताती हैं कि वे क्या नहीं जाँचतीं। वर्कशॉप आपके उदाहरण समय-सीमित worker में चलाता है; कॉपी किए गए regex को अपनी सुरक्षा चाहिए ([सुरक्षा मॉडल](../SECURITY_MODEL.md))।
- **परीक्षित।** हर रेसिपी और इस README का हर उदाहरण टेस्ट सूट में फिर से कंपाइल होता है ([टेस्टिंग](../TESTING.md))।

[आर्किटेक्चर](../ARCHITECTURE.md) · [संगतता](../COMPATIBILITY.md) · [योगदान](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [बदलाव](../../CHANGELOG.md) · [सुरक्षा](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

अगर यहाँ के किसी नियम ने आपको आँखें सिकोड़ने से बचाया, तो एक ⭐ दूसरे डेवलपरों को इसे खोजने में मदद करता है।

</div>
