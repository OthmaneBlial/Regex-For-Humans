# Regex For Humans

Leia uma regex de JavaScript em inglês simples. Veja qual trecho corresponde ao seu texto e mude o padrão editando as palavras.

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

[Experimentar a oficina](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [Site](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [Sintaxe](../LANGUAGE.md)

## Encontre o erro que não aparece

O padrão de preços aceita `12x34`. Use um ponto literal para exigir o separador decimal.

[![O ponto sem escape permite 12x34. O ponto literal rejeita esse exemplo.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

O padrão cobre toda a cadeia com duas letras ASCII maiúsculas, um hífen e quatro dígitos.

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · **Português do Brasil** · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

## Leia uma regex de volta

Herdou um padrão que ninguém consegue ler? `regexToRules` transforma uma regex compatível em regras editáveis, que compilam de volta para a mesma regex.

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

O leitor do código atual mantém as flags originais. Quando falta a flag Unicode, o editor avisa que as regras editáveis podem se comportar de outra forma.

## Escreva regras, receba uma regex

Um identificador de fatura começa com `INV-` e termina com dois a seis dígitos ASCII.

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Aceita `INV-12` e `INV-123456`. Rejeita `INV-1` e `INV-1234567`. Troque `between 2 and 6 digits` por `between 4 and 6 digits` para ver o padrão e os resultados mudarem. [Abrir o exemplo de fatura](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## Entenda uma falha

Experimente `INV-1`. O prefixo corresponde e falta um segundo dígito. A oficina mostra onde o motor para quando consegue verificar o motivo.

## Instalação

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

Node.js 22+, sem dependências em tempo de execução, ESM com declarações TypeScript. A biblioteca, a [linha de comando](../CLI.md) e a oficina usam o mesmo compilador. A [oficina](https://othmaneblial.github.io/Regex-For-Humans/workshop/) não precisa de instalação.

## Dê nome ao que você captura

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

Capturas são grupos nativos de JavaScript. Escreva `same as capture "year"` para exigir o mesmo texto de novo.

## O vocabulário num relance

| Escreva | Receba |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Blocos como `either { … }` têm uma regra por linha dentro das chaves. O [guia da linguagem](../LANGUAGE.md) cobre cada regra, flag, classe Unicode, asserção e limite.

## Receitas prontas para abrir

| Receita | O que verifica |
| --- | --- |
| [Validar uma data do calendário](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Mês 01–12, dia 01–31, capturados como ano, mês e dia |
| [Validar um endereço IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Quatro números de 0 a 255, sem zeros à esquerda |
| [Validar um horário de 24 horas](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` a `23:59` |
| [Validar a sintaxe SemVer 2.0](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Núcleo, pré-lançamento e metadados de build |
| [Extrair campos nomeados de um log](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Nível e código, pelo nome |
| [Encontrar uma palavra repetida](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Uma palavra e depois a mesma palavra |

Cada receita traz exemplos que devem e não devem casar, e uma nota sobre o que ela não verifica. Veja [todas as receitas](../RECIPES.md) e quatro [exemplos complexos](../COMPLEX-EXAMPLES.md) com **35 casos aceitos ou recusados**.

## Por que confiar no resultado

- **Determinístico.** Um analisador, não um modelo: as mesmas regras sempre geram a mesma regex. Sem IA, sem rede, sem telemetria.
- **Nativo.** O resultado é um `RegExp` comum; na hora de casar, só o motor roda. As [exportações](../LANGUAGE.md#engine-exports) para Python, Rust, Go, Java, C#, PHP e Ruby são comparadas com esses motores.
- **Honesto sobre os limites.** As receitas dizem o que não verificam. A oficina testa seus exemplos num worker com tempo limitado; uma regex copiada precisa das próprias proteções ([modelo de segurança](../SECURITY_MODEL.md)).
- **Testado.** Cada receita e cada exemplo deste README são recompilados pela suíte de testes ([testes](../TESTING.md)).

[Arquitetura](../ARCHITECTURE.md) · [Compatibilidade](../COMPATIBILITY.md) · [Contribuir](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Mudanças](../../CHANGELOG.md) · [Segurança](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

Se uma regra daqui poupou você de apertar os olhos, uma ⭐ ajuda outros desenvolvedores a encontrar o projeto.

</div>
