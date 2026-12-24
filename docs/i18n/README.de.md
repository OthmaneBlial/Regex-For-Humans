<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**Regex einfügen. Lesen, was er sagt**<br>
Sieh, was er findet, welchen Fehler er versteckt und welcher Text ihn aufhängt.

**[Deinen einfügen →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Werkstatt](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 Rezepte](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Spickzettel](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>Für JavaScript, Python, PHP, Go, Java, C#, Ruby und Rust. Ohne KI, ohne Konto, ohne Tracking. Dein Muster bleibt auf deinem Gerät.</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · **Deutsch** · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## Den versteckten Fehler sehen

Das Muster `^https://app.example\.com$` scheint nur eine Adresse zuzulassen. Es lässt auch `https://app-example.com` durch, denn der erste Punkt hat keinen Backslash und bedeutet „beliebiges Zeichen“.

Der Leser markiert diesen Punkt, zeigt die durchgerutschte Adresse und schreibt den korrigierten Regex. [Ausprobieren](https://othmaneblial.github.io/Regex-For-Humans/) · [Film ansehen, 1 min 17 s (Englisch)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## Jedes Muster lesen

| Du siehst | Er sagt |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

Füge das Muster, das `/Literal/Flags` oder die ganze Codezeile ein. `re.compile(r"(?P<year>\d{4})\Z")` wird als Python erkannt und nach den Regeln von Python gelesen.

Ein härterer Fall: `/\B(?=(\d{3})+(?!\d))/g` findet, wo die Kommas hingehören, und aus `1234567` wird `1,234,567`.

## Den Text finden, der ihn aufhängt

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

Er rät nicht anhand der Form des Musters. Er baut einen Text, lässt den Regex mit Zeitlimit darauf laufen und zeigt dir diesen Text. Kann er eine schnellere Fassung schreiben, prüft er zuerst, ob beide dasselbe finden.

## Dem Coding-Agenten geben

Claude Code, Codex und Cursor schreiben Regexe, die richtig aussehen. Lass sie vorher prüfen:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

Sie bekommen drei Werkzeuge: einen Regex erklären, an Texten testen und zwei vergleichen. Der Server läuft auf deinem Rechner und hat keinen Netzzugriff. [Einrichtung für Codex, Cursor und andere](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## Einen aus Wörtern schreiben

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>Dieses Beispiel kopieren</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Findet `INV-12` und `INV-123456`. Lehnt `INV-1` und `INV-1234567` ab.

Ändere `between 2 and 6 digits` zu `between 4 and 6 digits`. Der neue Regex enthält `\d{4,6}`. [Rechnungsrezept öffnen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>Einen Regex in Regeln verwandeln</b></summary>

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
<summary><b>Teile benennen, die du behalten willst</b></summary>

Das prüft die Form eines Datums und benennt seine Felder. Das Kalenderrezept prüft auch die Bereiche.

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
<summary><b>Die Wörter auf einen Blick</b></summary>

| Du sagst | Du bekommst |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Schreibe jede Regel eines Blocks in eine eigene Zeile. [Alle Wörter und Flags](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## Dort nutzen, wo dir Regexe begegnen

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

| Wo | Was du bekommst |
| --- | --- |
| **[Browser](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Lesen, testen, ersetzen, extrahieren, vergleichen, zeichnen und in neun Sprachen exportieren |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` mit einem Muster und, wenn du willst, einem Text |
| **[Coding-Agenten](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | Ein lokaler MCP-Server |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Regexe in acht Sprachen beim Überfahren lesen (vorerst aus dem Quellcode bauen) |
| **[Pull Requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | Eine Action, die jeden geänderten Regex erklärt und langsame meldet |
| **[JavaScript und TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Eine ESM-Bibliothek für Node.js 22 oder neuer, ohne Abhängigkeiten |

## Mit einem getesteten Rezept anfangen

| Rezept | Prüft |
| --- | --- |
| [Kalenderdatum](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Monats- und Tagesbereiche mit benannten Feldern |
| [IPv4-Adresse](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Vier Felder von 0 bis 255 ohne führende Nullen |
| [24-Stunden-Zeit](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` bis `23:59` |
| [Semantische Version](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Version, Vorabversion und Build |
| [Protokollfelder](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Stufe und Code, benannt erfasst |
| [Wiederholtes Wort](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Ein Wort, gefolgt vom selben Wort |

Jedes Rezept bringt Texte mit, die passen, und Texte, die nicht passen, und sagt, was es nicht prüft. Vier lange Beispiele ergänzen **35 angenommene oder abgelehnte Fälle**. [Alle 60 Rezepte](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Lange Beispiele](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## Was er dir nicht sagen kann

- **„Kein langsamer Text gefunden“ ist kein Beweis.** Es heißt nur, dass die gebauten Texte hier schnell genug gelesen wurden.
- **Tests laufen in JavaScript.** Für die sieben anderen Sprachen läuft ein gleichwertiges Muster, und das wird gesagt. Kann JavaScript ein Muster nicht ausführen, bleibt dir die Erklärung.
- **Er weiß nicht, was du wolltest.** Er sagt, was der Regex tut. Ob das richtig ist, entscheidest du.

[Ein fairer Vergleich mit Regex101](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [Kompatibilität](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Sicherheitsmodell](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**Hat er dir einen Regex erklärt, an dem du hingst? [Lass einen Stern da](https://github.com/OthmaneBlial/Regex-For-Humans), damit andere ihn finden.**

[Mitmachen](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Änderungen](../../CHANGELOG.md) · [Sicherheit](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
