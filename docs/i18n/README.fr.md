<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**Collez un regex. Lisez ce qu’il dit**<br>
Voyez ce qu’il accepte, l’erreur qu’il cache et le texte qui le bloque.

**[Collez le vôtre →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Atelier](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 recettes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Aide-mémoire](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>Pour JavaScript, Python, PHP, Go, Java, C#, Ruby et Rust. Sans IA, sans compte, sans traçage. Votre motif reste sur votre appareil.</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · **Français** · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## Voir l’erreur qu’il cache

Le motif `^https://app.example\.com$` semble n’autoriser qu’une adresse. Il laisse aussi passer `https://app-example.com`, car le premier point n’a pas de barre oblique inverse et signifie « n’importe quel caractère ».

Le lecteur marque ce point, montre l’adresse qui passe et écrit le regex corrigé. [Essayer](https://othmaneblial.github.io/Regex-For-Humans/) · [Voir le film, 1 min 17 s (en anglais)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## Lire n’importe quel motif

| Vous voyez | Il dit |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | Le texte entier doit être : au moins 8 caractères (sans saut de ligne) ; il doit contenir une majuscule (A–Z) et un chiffre. |
| `/^\d{5}(?:-\d{4})?$/` | Le texte entier doit être : 5 chiffres, puis éventuellement ("-", puis 4 chiffres). |
| `/^\s+\|\s+$/g` | Trouve soit 1 ou plusieurs caractères d’espacement au début du texte, soit 1 ou plusieurs caractères d’espacement à la fin du texte. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | Le texte entier doit être : "#", puis (soit 3 caractères parmi 0–9 ou a–f, soit 6 caractères parmi 0–9 ou a–f), sans tenir compte de la casse. |

Collez le motif, le `/littéral/options` ou toute la ligne de code. `re.compile(r"(?P<year>\d{4})\Z")` est reconnu comme du Python et lu avec les règles de Python.

Un plus retors : `/\B(?=(\d{3})+(?!\d))/g` trouve où placer les virgules, et `1234567` devient `1,234,567`.

## Trouver le texte qui le bloque

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

Il ne devine pas d’après la forme du motif. Il construit un texte, lance le regex dessus avec une limite de temps, puis vous montre ce texte. Quand il peut écrire une version plus rapide, il vérifie que les deux trouvent la même chose avant de la proposer.

## Le donner à votre agent de code

Claude Code, Codex et Cursor écrivent des regex qui ont l’air justes. Laissez-les vérifier d’abord :

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

Ils reçoivent trois outils : expliquer un regex, l’essayer sur des textes et en comparer deux. Le serveur tourne sur votre ordinateur et n’a pas accès au réseau. [Installation pour Codex, Cursor et les autres](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## En écrire un avec des mots

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>Copier cet exemple</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Accepte `INV-12` et `INV-123456`. Refuse `INV-1` et `INV-1234567`.

Remplacez `between 2 and 6 digits` par `between 4 and 6 digits`. Le regex obtenu contient `\d{4,6}`. [Ouvrir la recette de la facture](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>Transformer un regex en règles</b></summary>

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
<summary><b>Nommer les parties à garder</b></summary>

Ceci vérifie la forme d’une date et nomme ses champs. La recette du calendrier vérifie aussi les plages.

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
<summary><b>Les mots en un coup d’œil</b></summary>

| Vous dites | Vous obtenez |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Mettez chaque règle d’un bloc sur sa propre ligne. [Tous les mots et options](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## L’utiliser là où vous croisez des regex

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

| Où | Ce que vous avez |
| --- | --- |
| **[Navigateur](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Lire, tester, remplacer, extraire, comparer, dessiner et exporter vers neuf langages |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` avec un motif, et un texte si vous en avez un |
| **[Agents de code](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | Un serveur MCP local |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Survolez un regex dans huit langages pour le lire (à compiler depuis les sources pour l’instant) |
| **[Pull requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | Une action qui explique chaque regex modifié et signale les lents |
| **[JavaScript et TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Une bibliothèque ESM pour Node.js 22 ou plus, sans dépendance |

## Partir d’une recette testée

| Recette | Vérifie |
| --- | --- |
| [Date du calendrier](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Plages des mois et des jours, champs nommés |
| [Adresse IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Quatre champs de 0 à 255 sans zéro en tête |
| [Heure sur 24 h](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` à `23:59` |
| [Version sémantique](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Version, préversion et build |
| [Champs de journal](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Niveau et code capturés par nom |
| [Mot répété](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Un mot suivi du même mot |

Chaque recette vient avec des textes acceptés et refusés, et dit ce qu’elle ne vérifie pas. Quatre longs exemples ajoutent **35 cas acceptés ou refusés**. [Les 60 recettes](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Longs exemples](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## Ce qu’il ne peut pas vous dire

- **« Aucun texte lent trouvé » n’est pas une preuve.** Les textes qu’il a construits ont été lus assez vite ici, rien de plus.
- **Les tests tournent en JavaScript.** Pour les sept autres langages, il lance un motif équivalent et le dit. Quand JavaScript ne peut pas lancer le motif, il vous reste la lecture.
- **Il ne sait pas ce que vous vouliez.** Il dit ce que fait le regex. À vous de décider si c’est juste.

[Une comparaison honnête avec Regex101](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [Compatibilité](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Modèle de sécurité](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**Il vous a expliqué un regex qui vous bloquait ? [Laissez une étoile](https://github.com/OthmaneBlial/Regex-For-Humans) pour que d’autres le trouvent.**

[Contribuer](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Journal des versions](../../CHANGELOG.md) · [Sécurité](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
