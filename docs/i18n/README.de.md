# Regex For Humans

Lies einen JavaScript-RegEx in einfachem Englisch. Prüfe, welche Teile auf deinen Text passen, und ändere das Muster über die Regeln.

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

[Werkstatt ausprobieren](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [Website](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [Syntax](../LANGUAGE.md)

## Den unsichtbaren Fehler finden

Der RegEx für Preise akzeptiert `12x34`. Ein maskierter Punkt verlangt das Dezimaltrennzeichen.

[![Der Platzhalter-Punkt akzeptiert 12x34. Ein wörtlicher Punkt lehnt diesen Text ab.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

Der gesamte Text besteht aus zwei ASCII-Großbuchstaben, einem Bindestrich und vier Ziffern.

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · **Deutsch** · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

## Einen Regex zurücklesen

Ein Muster geerbt, das niemand lesen kann? `regexToRules` macht aus einem unterstützten Regex bearbeitbare Regeln, die wieder genau diesen Regex ergeben.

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

Die Leseansicht im aktuellen Quellcode behält die ursprünglichen Flags bei. Bei Mustern ohne Unicode-Flag weist die Werkstatt auf mögliche Unterschiede in den bearbeitbaren Regeln hin.

## Regeln schreiben, Regex erhalten

Eine Rechnungsnummer beginnt mit `INV-` und endet nach zwei bis sechs ASCII-Ziffern.

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

`INV-12` und `INV-123456` passen. `INV-1` und `INV-1234567` werden abgelehnt. Ersetze `between 2 and 6 digits` durch `between 4 and 6 digits` und prüfe das neue Muster und die Ergebnisse. [Beispiel für Rechnungsnummern öffnen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## Einen fehlgeschlagenen Treffer verstehen

Probiere `INV-1`. Das Präfix passt, aber die zweite Ziffer fehlt. Wenn sich der Abbruch belegen lässt, zeigt die Werkstatt seine Position.

## Installation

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

Node.js 22+, keine Laufzeitabhängigkeiten, ESM mit TypeScript-Deklarationen. Bibliothek, [Kommandozeile](../CLI.md) und Werkstatt nutzen denselben Compiler. Die [Werkstatt](https://othmaneblial.github.io/Regex-For-Humans/workshop/) braucht keine Installation.

## Benennen, was erfasst wird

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

Erfassungen sind native JavaScript-Gruppen. Mit `same as capture "year"` wird derselbe Text noch einmal verlangt.

## Das Vokabular auf einen Blick

| Schreiben | Erhalten |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Blöcke wie `either { … }` enthalten eine Regel pro Zeile zwischen den Klammern. Der [Sprachleitfaden](../LANGUAGE.md) beschreibt jede Regel, jedes Flag, Unicode-Klassen, Lookarounds und Grenzen.

## Rezepte zum Öffnen

| Rezept | Was es prüft |
| --- | --- |
| [Ein Kalenderdatum prüfen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Monat 01–12, Tag 01–31, erfasst als Jahr, Monat und Tag |
| [Eine IPv4-Adresse prüfen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Vier Zahlen von 0 bis 255, ohne führende Nullen |
| [Eine 24-Stunden-Uhrzeit prüfen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` bis `23:59` |
| [SemVer-2.0-Syntax prüfen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Kern, Vorabversion und Build-Teil |
| [Benannte Felder aus einem Log lesen](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Level und Code, mit Namen |
| [Ein wiederholtes Wort finden](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Ein Wort, dann dasselbe Wort noch einmal |

Jedes Rezept bringt Beispiele mit, die passen und nicht passen müssen, und einen Hinweis, was es nicht prüft. Siehe [alle Rezepte](../RECIPES.md) und vier [komplexe Beispiele](../COMPLEX-EXAMPLES.md) mit **35 akzeptierten oder abgelehnten Fällen**.

## Warum man dem Ergebnis trauen kann

- **Deterministisch.** Ein Parser, kein Modell: dieselben Regeln ergeben immer denselben Regex. Keine KI, kein Netzwerk, keine Telemetrie.
- **Nativ.** Das Ergebnis ist ein gewöhnlicher `RegExp`; beim Suchen läuft nur die Engine. [Exporte](../LANGUAGE.md#engine-exports) nach Python, Rust, Go, Java, C#, PHP und Ruby werden mit diesen Engines verglichen.
- **Ehrlich über Grenzen.** Rezepte sagen, was sie nicht prüfen. Die Werkstatt testet Beispiele in einem zeitbegrenzten Worker; ein kopierter Regex braucht eigene Schutzmaßnahmen ([Sicherheitsmodell](../SECURITY_MODEL.md)).
- **Getestet.** Jedes Rezept und jedes Beispiel dieses README wird von der Testsuite neu kompiliert ([Tests](../TESTING.md)).

[Architektur](../ARCHITECTURE.md) · [Kompatibilität](../COMPATIBILITY.md) · [Mitwirken](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Änderungen](../../CHANGELOG.md) · [Sicherheit](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

Wenn dir eine Regel hier das Zusammenkneifen der Augen erspart hat, hilft ein ⭐ anderen, das Projekt zu finden.

</div>
