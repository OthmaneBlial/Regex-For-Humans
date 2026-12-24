<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**Cole um regex. Leia o que ele diz**<br>
Veja o que ele aceita, o erro que ele esconde e o texto que o trava.

**[Cole o seu →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Oficina](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 receitas](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Resumo da sintaxe](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>Para JavaScript, Python, PHP, Go, Java, C#, Ruby e Rust. Sem IA, sem conta, sem rastreamento. Seu padrão fica no seu dispositivo.</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · **Português do Brasil** · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## Ver o erro que ele esconde

O padrão `^https://app.example\.com$` parece aceitar um só endereço. Ele também deixa passar `https://app-example.com`, porque o primeiro ponto não tem barra invertida e significa “qualquer caractere”.

O leitor marca esse ponto, mostra o endereço que passa e escreve o regex corrigido. [Experimente](https://othmaneblial.github.io/Regex-For-Humans/) · [Ver o filme, 1 min 17 s (em inglês)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## Ler qualquer padrão

| Você vê | Ele diz |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

Cole o padrão, o `/literal/opções` ou a linha de código inteira. `re.compile(r"(?P<year>\d{4})\Z")` é reconhecido como Python e lido com as regras do Python.

Um mais difícil: `/\B(?=(\d{3})+(?!\d))/g` acha onde vão as vírgulas, e `1234567` vira `1,234,567`.

## Achar o texto que o trava

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

Ele não adivinha pela forma do padrão. Monta um texto, roda o regex nele com um limite de tempo e mostra esse texto a você. Quando consegue escrever uma versão mais rápida, confere se as duas encontram a mesma coisa antes de oferecê-la.

## Dar ao seu agente de código

Claude Code, Codex e Cursor escrevem regexes que parecem certos. Deixe que confiram antes:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

Eles recebem três ferramentas: explicar um regex, testá-lo em textos e comparar dois. O servidor roda no seu computador e não acessa a rede. [Instalação para Codex, Cursor e outros](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## Escrever um com palavras

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>Copiar este exemplo</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Aceita `INV-12` e `INV-123456`. Recusa `INV-1` e `INV-1234567`.

Troque `between 2 and 6 digits` por `between 4 and 6 digits`. O regex resultante contém `\d{4,6}`. [Abrir a receita da fatura](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>Transformar um regex em regras</b></summary>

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
<summary><b>Dar nome às partes que você quer guardar</b></summary>

Isto confere a forma de uma data e dá nome aos campos. A receita do calendário confere também os intervalos.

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
<summary><b>As palavras num relance</b></summary>

| Você diz | Você obtém |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Coloque cada regra de um bloco em sua própria linha. [Todas as palavras e opções](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## Usar onde você encontra regexes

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

| Onde | O que você tem |
| --- | --- |
| **[Navegador](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Ler, testar, substituir, extrair, comparar, desenhar e exportar para nove linguagens |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` com um padrão, e um texto se você tiver |
| **[Agentes de código](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | Um servidor MCP local |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Passe o mouse sobre um regex em oito linguagens para lê-lo (por enquanto, compile a partir do código) |
| **[Pull requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | Uma action que explica cada regex alterado e aponta os lentos |
| **[JavaScript e TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Uma biblioteca ESM para Node.js 22 ou mais recente, sem dependências |

## Começar de uma receita testada

| Receita | Confere |
| --- | --- |
| [Data do calendário](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Intervalos de mês e dia com campos nomeados |
| [Endereço IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Quatro campos de 0 a 255 sem zeros à esquerda |
| [Hora de 24 h](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` a `23:59` |
| [Versão semântica](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Versão, pré-lançamento e build |
| [Campos de log](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Nível e código capturados por nome |
| [Palavra repetida](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Uma palavra seguida da mesma palavra |

Cada receita vem com textos que passam e textos que falham, e diz o que não confere. Quatro exemplos longos somam **35 casos aceitos ou recusados**. [As 60 receitas](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Exemplos longos](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## O que ele não pode dizer

- **“Nenhum texto lento encontrado” não é uma prova.** Significa apenas que os textos que ele montou foram lidos rápido aqui.
- **Os testes rodam em JavaScript.** Para as outras sete linguagens, ele roda um padrão equivalente e avisa. Quando o JavaScript não consegue rodar o padrão, você ainda tem a leitura.
- **Ele não sabe o que você queria.** Ele diz o que o regex faz. Você decide se está certo.

[Uma comparação justa com o Regex101](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [Compatibilidade](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Modelo de segurança](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**Ele explicou um regex que travava você? [Deixe uma estrela](https://github.com/OthmaneBlial/Regex-For-Humans) para que outras pessoas o encontrem.**

[Contribuir](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Mudanças](../../CHANGELOG.md) · [Segurança](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
