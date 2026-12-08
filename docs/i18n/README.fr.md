# Regex For Humans

Lisez un regex JavaScript en anglais simple. Voyez quelle partie correspond à votre texte, puis modifiez le motif en changeant les mots.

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

[Essayer l’atelier](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [Site](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [Syntaxe](../LANGUAGE.md)

## Repérer l’erreur invisible

Le motif de prix accepte `12x34`. Rendez le point littéral pour exiger le séparateur décimal.

[![Sans échappement, le point accepte le x de 12x34. Une fois le point rendu littéral, cet exemple échoue.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

Deux lettres ASCII majuscules, un tiret et quatre chiffres couvrent toute la chaîne.

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · **Français** · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

## Relire un regex

Vous héritez d’un motif illisible ? `regexToRules` transforme un regex pris en charge en règles modifiables, qui se recompilent en ce même regex.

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

Le lecteur du code actuel conserve les indicateurs d’origine. Lorsque le mode Unicode manque, l’atelier signale les différences possibles dans les règles modifiables.

## Des règles, un regex

Un identifiant de facture commence par `INV-` et se termine par deux à six chiffres ASCII.

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Accepte `INV-12` et `INV-123456`. Refuse `INV-1` et `INV-1234567`. Remplacez `between 2 and 6 digits` par `between 4 and 6 digits` pour voir le motif et les résultats changer. [Ouvrir l’exemple de facture](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## Comprendre un échec

Essayez `INV-1`. Le préfixe correspond, puis il manque un deuxième chiffre. L’atelier indique où le moteur s’arrête quand il peut le vérifier.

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

Node.js 22+, aucune dépendance à l’exécution, ESM avec déclarations TypeScript. La bibliothèque, la [ligne de commande](../CLI.md) et l’atelier partagent le même compilateur. L’[atelier](https://othmaneblial.github.io/Regex-For-Humans/workshop/) ne demande aucune installation.

## Nommez ce que vous capturez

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

Les captures sont des groupes JavaScript natifs. Écrivez `same as capture "year"` pour exiger à nouveau le même texte.

## Le vocabulaire en un coup d’œil

| Dites | Obtenez |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Les blocs comme `either { … }` contiennent une règle par ligne entre les accolades. Le [guide du langage](../LANGUAGE.md) décrit chaque règle, option, classe Unicode, assertion et limite.

## Recettes prêtes à ouvrir

| Recette | Ce qu’elle vérifie |
| --- | --- |
| [Valider une date du calendrier](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Mois 01–12, jour 01–31, capturés en année, mois et jour |
| [Valider une adresse IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Quatre nombres de 0 à 255, sans zéro initial |
| [Valider une heure sur 24 heures](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` à `23:59` |
| [Valider la syntaxe SemVer 2.0](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Version, préversion et métadonnées de build |
| [Extraire des champs nommés d’un journal](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Niveau et code, par leur nom |
| [Repérer un mot répété](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Un mot, puis ce même mot |

Chaque recette fournit des exemples qui doivent et ne doivent pas correspondre, et une note sur ce qu’elle ne vérifie pas. Voir [toutes les recettes](../RECIPES.md) et quatre [exemples complexes](../COMPLEX-EXAMPLES.md) avec **35 cas acceptés ou refusés**.

## Pourquoi vous fier au résultat

- **Déterministe.** Un analyseur, pas un modèle : les mêmes règles donnent toujours le même regex. Pas d’IA, pas de réseau, pas de télémétrie.
- **Natif.** Le résultat est un `RegExp` ordinaire ; seul le moteur s’exécute au moment de la recherche. Les [exports](../LANGUAGE.md#engine-exports) vers Python, Rust, Go, Java, C#, PHP et Ruby sont comparés à ces moteurs.
- **Honnête sur ses limites.** Les recettes disent ce qu’elles ne vérifient pas. L’atelier teste vos exemples dans un worker limité dans le temps ; un regex copié a besoin de ses propres garde-fous ([modèle de sécurité](../SECURITY_MODEL.md)).
- **Testé.** Chaque recette et chaque exemple du README sont recompilés par la suite de tests ([tests](../TESTING.md)).

[Architecture](../ARCHITECTURE.md) · [Compatibilité](../COMPATIBILITY.md) · [Contribuer](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Journal des modifications](../../CHANGELOG.md) · [Sécurité](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

Si une règle vous a évité de plisser les yeux, une ⭐ aide d’autres développeurs à trouver le projet.

</div>
