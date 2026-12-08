# Regex For Humans

Lee una regex de JavaScript en inglés sencillo. Comprueba qué parte coincide con tu texto y cambia el patrón editando las palabras.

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

[Probar el taller](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [Sitio web](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [Sintaxis](../LANGUAGE.md)

## Encuentra el error que no se ve

La regex de precios acepta `12x34`. Convierte el punto en un carácter literal para exigir el separador decimal.

[![El punto sin escapar permite 12x34. El punto literal rechaza ese ejemplo.](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

El patrón abarca toda la cadena con dos letras ASCII mayúsculas, un guion y cuatro dígitos.

[English](../../README.md) · [简体中文](README.zh-CN.md) · **Español** · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

## Lee una regex al revés

¿Heredaste un patrón que nadie entiende? `regexToRules` convierte una regex compatible en reglas editables, que vuelven a compilarse en la misma regex.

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

El lector del código actual conserva las opciones originales. Si falta la opción Unicode, el taller avisa cuando las reglas editables pueden cambiar el resultado.

## Escribe reglas, obtén una regex

Un identificador de factura empieza con `INV-` y termina con dos a seis dígitos ASCII.

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

Acepta `INV-12` e `INV-123456`. Rechaza `INV-1` e `INV-1234567`. Cambia `between 2 and 6 digits` por `between 4 and 6 digits` para ver cómo cambian el patrón y los resultados. [Abrir el ejemplo de factura](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## Corregir una coincidencia fallida

Prueba `INV-1`. El prefijo coincide y luego falta un segundo dígito. El taller indica dónde se detiene el motor cuando puede verificarlo.

## Instalación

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

Node.js 22+, sin dependencias en tiempo de ejecución, ESM con declaraciones de TypeScript. La biblioteca, la [línea de comandos](../CLI.md) y el taller comparten un único compilador. El [taller](https://othmaneblial.github.io/Regex-For-Humans/workshop/) no necesita instalación.

## Nombra lo que capturas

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

Las capturas son grupos nativos de JavaScript. Escribe `same as capture "year"` para exigir otra vez el mismo texto.

## El vocabulario de un vistazo

| Escribe | Obtienes |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

Los bloques como `either { … }` llevan una regla por línea dentro de las llaves. La [guía del lenguaje](../LANGUAGE.md) cubre cada regla, flag, clase Unicode, aserción y límite.

## Recetas listas para abrir

| Receta | Qué comprueba |
| --- | --- |
| [Validar una fecha del calendario](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | Mes 01–12, día 01–31, capturados como año, mes y día |
| [Validar una dirección IPv4](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | Cuatro números de 0 a 255, sin ceros a la izquierda |
| [Validar una hora de 24 horas](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | De `00:00` a `23:59` |
| [Validar la sintaxis de SemVer 2.0](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | Núcleo, prelanzamiento y metadatos de compilación |
| [Extraer campos con nombre de un registro](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | Nivel y código, por nombre |
| [Detectar una palabra repetida](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | Una palabra y luego la misma palabra |

Cada receta incluye ejemplos que deben y no deben coincidir, y una nota sobre lo que no comprueba. Consulta [todas las recetas](../RECIPES.md) y cuatro [ejemplos complejos](../COMPLEX-EXAMPLES.md) con **35 casos aceptados o rechazados**.

## Por qué fiarte del resultado

- **Determinista.** Un analizador, no un modelo: las mismas reglas siempre dan la misma regex. Sin IA, sin red, sin telemetría.
- **Nativo.** El resultado es un `RegExp` corriente; al buscar solo se ejecuta el motor. Las [exportaciones](../LANGUAGE.md#engine-exports) a Python, Rust, Go, Java, C#, PHP y Ruby se comparan con esos motores.
- **Honesto con sus límites.** Las recetas dicen lo que no comprueban. El taller prueba tus ejemplos en un worker con tiempo limitado; una regex copiada necesita sus propias protecciones ([modelo de seguridad](../SECURITY_MODEL.md)).
- **Probado.** Cada receta y cada ejemplo del README se recompilan en la batería de pruebas ([pruebas](../TESTING.md)).

[Arquitectura](../ARCHITECTURE.md) · [Compatibilidad](../COMPATIBILITY.md) · [Contribuir](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [Cambios](../../CHANGELOG.md) · [Seguridad](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

Si una regla te ahorró entrecerrar los ojos, una ⭐ ayuda a otros desarrolladores a encontrar el proyecto.

</div>
