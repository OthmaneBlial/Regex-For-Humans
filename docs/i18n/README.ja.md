<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**正規表現を貼ると、意味が読める**<br>
何にマッチするか、隠れたミス、固まる原因になる文字列まで分かります。

**[正規表現を貼る →](https://othmaneblial.github.io/Regex-For-Humans/)**

[ワークショップ](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 のレシピ](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [チートシート](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>JavaScript、Python、PHP、Go、Java、C#、Ruby、Rust に対応。AI もアカウントもトラッキングもなし。パターンは端末の外に出ません。</sub>

[English](../../README.md) · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · **日本語** · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## 隠れたミスを見つける

`^https://app.example\.com$` は一つのアドレスだけを通すように見えます。実際には `https://app-example.com` も通します。最初のドットにバックスラッシュがなく、「任意の文字」を意味するからです。

リーダーはそのドットに印を付け、すり抜けるアドレスを示し、直した正規表現を書きます。 [試す](https://othmaneblial.github.io/Regex-For-Humans/) · [動画を見る（1分17秒、英語）](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## どんなパターンも読む

| パターン | 意味 |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | The whole text must be 8 or more characters (no line breaks); it must contain an uppercase letter (A–Z) and a digit. |
| `/^\d{5}(?:-\d{4})?$/` | The whole text must be 5 digits, then optionally ("-", then 4 digits). |
| `/^\s+\|\s+$/g` | Finds either one or more whitespace characters at the start of the text or one or more whitespace characters at the end of the text. |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | The whole text must be "#", then (either (3 characters from 0–9 or a–f) or (6 characters from 0–9 or a–f)), ignoring case. |

パターンだけでも、`/リテラル/フラグ` でも、コードの行ごとでも貼れます。`re.compile(r"(?P<year>\d{4})\Z")` は Python と判定され、Python の規則で読まれます。

もっと手ごわい例: `/\B(?=(\d{3})+(?!\d))/g` はカンマを入れる位置を見つけ、`1234567` を `1,234,567` にします。

## 固まる文字列を見つける

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

パターンの形から推測するのではありません。文字列を作り、時間制限付きで実際に実行し、その文字列を見せます。より速い書き方ができる場合は、両方が同じ結果になることを確かめてから提案します。

## コーディングエージェントに渡す

Claude Code、Codex、Cursor は、正しそうに見える正規表現を書きます。先に確認させましょう。

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

使えるツールは三つです。正規表現の説明、文字列でのテスト、二つの比較。サーバーは手元のコンピューターで動き、ネットワークには接続しません。 [Codex、Cursor などの設定](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## 言葉から書く

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>この例をコピー</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

`INV-12` と `INV-123456` にマッチします。`INV-1` と `INV-1234567` にはマッチしません。

`between 2 and 6 digits` を `between 4 and 6 digits` に変えると、正規表現は `\d{4,6}` を含みます。 [請求書のレシピを開く](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>正規表現をルールに戻す</b></summary>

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
<summary><b>残したい部分に名前を付ける</b></summary>

日付の形を確認し、各項目に名前を付けます。カレンダーのレシピは値の範囲も確認します。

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
<summary><b>言葉の一覧</b></summary>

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

ブロック内のルールは一行に一つずつ書きます。 [すべての言葉とフラグ](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## 正規表現に出会う場所で使う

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

| 場所 | できること |
| --- | --- |
| **[ブラウザー](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | 読む、試す、置換、抽出、比較、図示、九つの言語への書き出し |
| **[ターミナル](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` にパターンと、必要なら文字列を渡す |
| **[コーディングエージェント](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | ローカルの MCP サーバー |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | 八つの言語で、正規表現にカーソルを合わせると読める（現在はソースからビルド） |
| **[プルリクエスト](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | 変更された正規表現を説明し、遅いものを知らせるアクション |
| **[JavaScript と TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | Node.js 22 以降の ESM ライブラリ。依存なし |

## テスト済みのレシピから始める

| レシピ | 確認する内容 |
| --- | --- |
| [カレンダーの日付](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | 月と日の範囲。項目に名前付き |
| [IPv4 アドレス](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 0 から 255 の四つの数。先頭のゼロなし |
| [24 時間表記の時刻](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` から `23:59` まで |
| [セマンティックバージョン](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | 本体、プレリリース、ビルド |
| [ログの項目](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | レベルとコードを名前付きで取得 |
| [繰り返された単語](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | 同じ単語が続く箇所 |

どのレシピにも、通る文字列と通らない文字列、そして確認しないことの説明が付きます。長い四つの例には、さらに **35 件の可否ケース**があります。 [60 のレシピすべて](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [長い例](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## 分からないこと

- **「遅い文字列は見つかりませんでした」は証明ではありません。**作った文字列がここでは十分速く処理された、という意味です。
- **テストは JavaScript で動きます。**ほかの七つの言語では同等のパターンを実行し、そのことを表示します。JavaScript で実行できない場合も、説明は読めます。
- **意図までは分かりません。**正規表現の動作を伝えます。それが正しいかはあなたが判断します。

[Regex101 との公平な比較](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [互換性](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [セキュリティモデル](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**困っていた正規表現が読めましたか？ [スターを付ける](https://github.com/OthmaneBlial/Regex-For-Humans)と、次の人が見つけやすくなります。**

[貢献](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [変更履歴](../../CHANGELOG.md) · [セキュリティ](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
