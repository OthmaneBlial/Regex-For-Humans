<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**Pega un regex. Lee lo que dice**<br>
Mira qué acepta, el error que esconde y el texto que lo bloquea.

**[Pega el tuyo →](https://othmaneblial.github.io/Regex-For-Humans/)**

[Taller](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 recetas](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Chuleta](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>Para JavaScript, Python, PHP, Go, Java, C#, Ruby y Rust. Sin IA, sin cuenta, sin rastreo. Tu patrón se queda en tu dispositivo.</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · **Español** · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## Ver el error que esconde

El patrón `^https://app.example\.com$` parece admitir una sola dirección. También deja pasar `https://app-example.com`, porque el primer punto no lleva barra invertida y significa «cualquier carácter».

El lector marca ese punto, muestra la dirección que se cuela y escribe el regex corregido. [Pruébalo](https://othmaneblial.github.io/Regex-For-Humans/) · [Ver el vídeo, 1 min 17 s (en inglés)](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## Leer cualquier patrón

| Ves | Dice |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | El texto completo debe ser: 8 o más caracteres (sin saltos de línea); debe contener una mayúscula (A–Z) y un dígito. |
| `/^\d{5}(?:-\d{4})?$/` | El texto completo debe ser: 5 dígitos, luego opcionalmente ("-", luego 4 dígitos). |
| `/^\s+\|\s+$/g` | Encuentra o bien 1 o más caracteres de espacio al inicio del texto, o bien 1 o más caracteres de espacio al final del texto. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | El texto completo debe ser: "#", luego (o bien 3 caracteres entre 0–9 o a–f, o bien 6 caracteres entre 0–9 o a–f), sin distinguir mayúsculas y minúsculas. |

Pega el patrón, el `/literal/opciones` o la línea de código entera. `re.compile(r"(?P<year>\d{4})\Z")` se reconoce como Python y se lee con las reglas de Python.

Uno más retorcido: `/\B(?=(\d{3})+(?!\d))/g` encuentra dónde van las comas, y `1234567` pasa a ser `1,234,567`.

## Encontrar el texto que lo bloquea

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

No adivina por la forma del patrón. Construye un texto, ejecuta el regex sobre él con un límite de tiempo y te muestra ese texto. Cuando puede escribir una versión más rápida, comprueba que las dos encuentran lo mismo antes de ofrecerla.

## Dárselo a tu agente de código

Claude Code, Codex y Cursor escriben regex que parecen correctos. Deja que lo comprueben antes:

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

Reciben tres herramientas: explicar un regex, probarlo con textos y comparar dos. El servidor se ejecuta en tu ordenador y no accede a la red. [Instalación para Codex, Cursor y otros](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## Escribir uno con palabras

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>Copiar este ejemplo</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Acepta `INV-12` y `INV-123456`. Rechaza `INV-1` y `INV-1234567`.

Cambia `between 2 and 6 digits` por `between 4 and 6 digits`. El regex resultante contiene `\d{4,6}`. [Abrir la receta de la factura](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>Convertir un regex en reglas</b></summary>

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
<summary><b>Nombrar las partes que quieres guardar</b></summary>

Esto comprueba la forma de una fecha y da nombre a sus campos. La receta del calendario comprueba también los rangos.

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
<summary><b>Las palabras de un vistazo</b></summary>

| Dices | Obtienes |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Pon cada regla de un bloque en su propia línea. [Todas las palabras y opciones](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## Usarlo donde te encuentras los regex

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

| Dónde | Qué obtienes |
| --- | --- |
| **[Navegador](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | Leer, probar, reemplazar, extraer, comparar, dibujar y exportar a nueve lenguajes |
| **[Terminal](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` con un patrón, y un texto si lo tienes |
| **[Agentes de código](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | Un servidor MCP local |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | Pasa el cursor sobre un regex en ocho lenguajes para leerlo (por ahora se compila desde el código) |
| **[Pull requests](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | Una acción que explica cada regex cambiado y avisa de los lentos |
| **[JavaScript y TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Una biblioteca ESM para Node.js 22 o posterior, sin dependencias |

## Empezar con una receta probada

| Receta | Comprueba |
| --- | --- |
| [Fecha del calendario](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Rangos de mes y día con campos con nombre |
| [Dirección IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Cuatro campos de 0 a 255 sin ceros iniciales |
| [Hora de 24 h](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` a `23:59` |
| [Versión semántica](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Versión, prelanzamiento y compilación |
| [Campos de registro](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Nivel y código capturados con nombre |
| [Palabra repetida](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Una palabra seguida de la misma palabra |

Cada receta trae textos que pasan y textos que fallan, y dice lo que no comprueba. Cuatro ejemplos largos suman **35 casos aceptados o rechazados**. [Las 60 recetas](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [Ejemplos largos](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## Lo que no puede decirte

- **«No se encontró un texto lento» no es una prueba.** Solo significa que los textos que construyó se leyeron con rapidez aquí.
- **Las pruebas se ejecutan en JavaScript.** Para los otros siete lenguajes ejecuta un patrón equivalente y lo dice. Si JavaScript no puede ejecutarlo, te queda la lectura.
- **No sabe qué querías.** Dice lo que hace el regex. Tú decides si es correcto.

[Una comparación justa con Regex101](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [Compatibilidad](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [Modelo de seguridad](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**¿Te explicó un regex que no entendías? [Deja una estrella](https://github.com/OthmaneBlial/Regex-For-Humans) para que otros lo encuentren.**

[Contribuir](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Cambios](../../CHANGELOG.md) · [Seguridad](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
