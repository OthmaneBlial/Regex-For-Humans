# Regex For Humans

JavaScript の正規表現を平易な英語で読み解きます。どの部分が入力に一致したかを確かめ、ルールの言葉を書き換えてパターンを編集できます。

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

[ワークショップを試す](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [Web サイト](https://othmaneblial.github.io/Regex-For-Humans/) · [npm](https://www.npmjs.com/package/regex-for-humans) · [構文](../LANGUAGE.md)

## 見えにくいバグを見つける

価格のパターンが `12x34` にも一致します。小数点だけを許可するには、ドットをエスケープします。

[![エスケープしていないドットは 12x34 の x に一致します。ドットを文字として指定すると一致しません。](https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme-banner.svg)](https://othmaneblial.github.io/Regex-For-Humans/)

```sh
printf '%s\n' '/^[A-Z]{2}-\d{4}$/u' |
  npx --yes regex-for-humans --reverse -
```

文字列全体が ASCII の大文字 2 文字、ハイフン 1 文字、数字 4 桁で構成されます。

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · **日本語** · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

## 正規表現をルールに読み戻す

誰も読めないパターンを引き継ぎましたか？ `regexToRules` は対応する正規表現を編集可能なルールに変換し、そのルールは同じ正規表現に再コンパイルされます。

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

現在のソースのリーダーは元のフラグを保持します。Unicode フラグがない場合、編集できるルールで挙動が変わる可能性をワークショップが知らせます。

## ルールを書けば正規表現になる

請求書番号は `INV-` で始まり、ASCII の数字 2〜6 桁が続きます。

<!-- example:invoice -->
```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

`INV-12` と `INV-123456` は一致します。`INV-1` と `INV-1234567` は一致しません。`between 2 and 6 digits` を `between 4 and 6 digits` に変えて、パターンと結果の変化を確かめてください。 [請求書番号の例を開く](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

## 一致しない理由を調べる

`INV-1` で試してください。接頭辞は一致しますが、2 桁目がありません。原因を確認できる場合、ワークショップは照合が止まった位置を示します。

## インストール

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

Node.js 22+、実行時依存なし、TypeScript 宣言付きの ESM。ライブラリ、[コマンドライン](../CLI.md)、ワークショップは同じコンパイラを使います。[ワークショップ](https://othmaneblial.github.io/Regex-For-Humans/workshop/)はインストール不要です。

## キャプチャに名前を付ける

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

キャプチャはネイティブな JavaScript のグループです。`same as capture "year"` と書けば、同じテキストをもう一度要求できます。

## 語彙早見表

| こう書く | こうなる |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

`either { … }` のようなブロックでは、波括弧の中に 1 行 1 ルールで書きます。すべてのルール、フラグ、Unicode クラス、先読み・後読み、制限は[言語ガイド](../LANGUAGE.md)にあります。

## すぐ開けるレシピ

| レシピ | 確認すること |
| --- | --- |
| [暦日付を検証する](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | 月 01–12、日 01–31 を年・月・日としてキャプチャ |
| [IPv4 アドレスを検証する](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 0 から 255 までの 4 つの数値、先頭ゼロなし |
| [24 時間制の時刻を検証する](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` から `23:59` まで |
| [SemVer 2.0 の構文を検証する](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | コア、プレリリース、ビルドの各部分 |
| [ログ断片から名前付きフィールドを抽出する](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | レベルとコードを名前で |
| [繰り返された単語に一致させる](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | ある単語のあとに同じ単語 |

どのレシピにも、一致すべき例と一致してはいけない例、そして確認しない点についての注記があります。[すべてのレシピ](../RECIPES.md)と、**35 件の受理・拒否ケース**を含む 4 つの[複雑な例](../COMPLEX-EXAMPLES.md)をご覧ください。

## 出力を信頼できる理由

- **決定的。** モデルではなくパーサーです。同じルールからは常に同じ正規表現が得られます。AI もネットワークもテレメトリもありません。
- **ネイティブ。** 出力は普通の `RegExp` で、照合時に動くのはエンジンだけです。Python、Rust、Go、Java、C#、PHP、Ruby への[エクスポート](../LANGUAGE.md#engine-exports)は、それぞれのエンジンと比較しています。
- **限界に正直。** レシピは確認しない点を明記します。ワークショップは例を時間制限付きの worker で実行します。コピーした正規表現には独自の安全策が必要です（[セキュリティモデル](../SECURITY_MODEL.md)）。
- **テスト済み。** すべてのレシピとこの README のすべての例は、テストスイートで再コンパイルされます（[テスト](../TESTING.md)）。

[アーキテクチャ](../ARCHITECTURE.md) · [互換性](../COMPATIBILITY.md) · [コントリビュート](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [変更履歴](../../CHANGELOG.md) · [セキュリティ](../../SECURITY.md) · [MIT](../../LICENSE)

<div align="center">

ここのルールで目を細める回数が減ったなら、⭐ がほかの開発者の発見を助けます。

</div>
