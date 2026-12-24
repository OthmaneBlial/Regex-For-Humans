<div align="center">

<a href="https://othmaneblial.github.io/Regex-For-Humans/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/hero-light.png" width="880" alt="The regex ^https://app.example\.com$ in color fields. Below it, in the same colors: the whole text must be https://app, then any character except a line break, then example.com. Below that, https://app-example.com, which it also takes.">
</picture>
</a>

# Regex For Humans

**粘贴正则，读懂它在说什么**<br>
看清它匹配什么、藏着什么错误，以及哪段文本会让它卡住。

**[粘贴你的正则 →](https://othmaneblial.github.io/Regex-For-Humans/)**

[工作台](https://othmaneblial.github.io/Regex-For-Humans/workshop/) · [60 个示例](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [速查表](https://othmaneblial.github.io/Regex-For-Humans/cheat-sheet/) · [npm](https://www.npmjs.com/package/regex-for-humans)

<sub>支持 JavaScript、Python、PHP、Go、Java、C#、Ruby 和 Rust。不用 AI，不用账号，不做跟踪。你的正则只留在你的设备上。</sub>

[English](../../README.md) · **简体中文** · [Español](README.es.md) · [Français](README.fr.md) · [Português do Brasil](README.pt-BR.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [हिन्दी](README.hi.md) · [العربية](README.ar.md) · [اردو](README.ur.md)

</div>

## 看出它藏着的错误

正则 `^https://app.example\.com$` 看起来只放行一个地址。它也放行 `https://app-example.com`，因为第一个点前面没有反斜杠，表示“任意字符”。

阅读器会标出这个点，给出漏过去的地址，并写出修好的正则。 [试一试](https://othmaneblial.github.io/Regex-For-Humans/) · [看短片（1 分 17 秒，英语）](https://othmaneblial.github.io/Regex-For-Humans/#film)

<a href="https://othmaneblial.github.io/Regex-For-Humans/#film"><img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/demo.gif" width="880" alt="The regex ^https://app.example\.com$ lets https://app-example.com in, and a login token is sent to it. Regex For Humans reads the regex in plain words, shows that address, and adds one backslash. The address is then refused."></a>

## 读懂任何正则

| 你看到的 | 它的意思 |
| --- | --- |
| `/^(?=.*[A-Z])(?=.*\d).{8,}$/` | 整个文本必须是：至少 8 个字符（不含换行符）；必须包含一个大写字母（A–Z） 和 一个数字。 |
| `/^\d{5}(?:-\d{4})?$/` | 整个文本必须是：5 个数字，然后是 可选的 ("-"，然后是 4 个数字)。 |
| `/^\s+\|\s+$/g` | 查找：位于文本开头的 一个或多个空白字符 或 位于文本结尾的 一个或多个空白字符 之一。 |
| `/^#(?:[\da-f]{3}\|[\da-f]{6})$/i` | 整个文本必须是："#"，然后是 ((3 个取自 0–9 或 a–f 的字符) 或 (6 个取自 0–9 或 a–f 的字符) 之一)，不分大小写。 |

可以粘贴正则本身、`/字面量/标志`，或整行代码。`re.compile(r"(?P<year>\d{4})\Z")` 会被识别为 Python，并按 Python 的规则来读。

更难的一个：`/\B(?=(\d{3})+(?!\d))/g` 找出该加逗号的位置，`1234567` 就变成 `1,234,567`。

## 找出让它卡住的文本

<a href="https://othmaneblial.github.io/Regex-For-Humans/redos-checker/">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/slow-light.png" width="880" alt="^(\w+\s?)*$ is still running after 1 second on a short row of a and an exclamation mark. The rewritten regex reads the same text in under 1 ms and gave the same answer on 1,505 test texts.">
</picture>
</a>

```sh
npx regex-for-humans '/^(\w+\s?)*$/'
```

它不靠正则的外形来猜。它会构造一段文本，在限定时间内运行正则，再把这段文本给你看。如果能写出更快的版本，它会先检查两者找到的内容是否相同，再推荐给你。

## 交给你的编程助手

Claude Code、Codex 和 Cursor 写的正则往往看着没错。让它们先检查：

```sh
claude mcp add regex -- npx -y regex-for-humans --mcp
```

它们会得到三个工具：解释正则、用文本测试正则、比较两个正则。服务器在你的电脑上运行，不访问网络。 [Codex、Cursor 等的安装方法](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)

## 用文字写正则

<a href="https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-dark.png">
<img src="https://raw.githubusercontent.com/OthmaneBlial/Regex-For-Humans/main/site/assets/readme/rules-light.png" width="880" alt="You write start, INV-, between 2 and 6 digits, end. You get ^INV-\d{2,6}$, each part in the color of its rule.">
</picture>
</a>

<details>
<summary><b>复制这个示例</b></summary>

```text
start "INV-"
between 2 and 6 digits
end
```

```js
/^INV-\d{2,6}$/u
```

匹配 `INV-12` 和 `INV-123456`。不匹配 `INV-1` 和 `INV-1234567`。

把 `between 2 and 6 digits` 改成 `between 4 and 6 digits`，新正则就包含 `\d{4,6}`。 [打开发票示例](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=invoice-number)

</details>

<details>
<summary><b>把正则变回规则</b></summary>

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
<summary><b>给要保留的部分命名</b></summary>

这里检查日期的格式，并给各字段命名。日历示例还会检查取值范围。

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
<summary><b>词汇一览</b></summary>

| 你写 | 你得到 |
| --- | --- |
| `start` · `end` | `^` · `$` |
| `3 digits` · `digits` | `\d{3}` · `\d+` |
| `between 2 and 4 letters` | `[A-Za-z]{2,4}` |
| `optional "-"` | `-?` |
| `one of: a, b` | `[ab]` |
| `either { "INFO" "WARN" }` | `(?:INFO\|WARN)` |
| `capture "id" { … }` | `(?<id>…)` |
| `not followed by { "x" }` | `(?!x)` |

块里的每条规则各占一行。 [所有词汇和标志](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/LANGUAGE.md)

</details>

## 在遇到正则的地方使用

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

| 在哪里 | 能做什么 |
| --- | --- |
| **[浏览器](https://othmaneblial.github.io/Regex-For-Humans/workshop/)** | 阅读、测试、替换、提取、比较、绘图，并导出到九种语言 |
| **[终端](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/CLI.md)** | `npx regex-for-humans` 加一个正则，也可以再加一段文本 |
| **[编程助手](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/MCP.md)** | 本地 MCP 服务器 |
| **[VS Code](https://github.com/OthmaneBlial/Regex-For-Humans/tree/main/editors/vscode)** | 在八种语言里把鼠标停在正则上就能读懂（目前需要从源码构建） |
| **[拉取请求](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/PULL_REQUESTS.md)** | 一个 Action，解释每个改动的正则并报告慢的正则 |
| **[JavaScript 和 TypeScript](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/ARCHITECTURE.md)** | ESM 库，需要 Node.js 22 或更高版本，没有依赖 |

## 从测试过的示例开始

| 示例 | 检查内容 |
| --- | --- |
| [日历日期](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=calendar-date) | 月和日的范围，字段有名字 |
| [IPv4 地址](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=ipv4-address) | 四个 0 到 255 的字段，没有前导零 |
| [24 小时制时间](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=clock-time) | `00:00` 到 `23:59` |
| [语义化版本](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=semantic-version) | 版本号、预发布和构建信息 |
| [日志字段](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=log-fields) | 按名字捕获级别和代码 |
| [重复的词](https://othmaneblial.github.io/Regex-For-Humans/workshop/?example=repeated-word) | 一个词后面跟着同一个词 |

每个示例都带有匹配和不匹配的文本，并说明它不检查什么。四个长示例另外提供 **35 个接受或拒绝的用例**。 [全部 60 个示例](https://othmaneblial.github.io/Regex-For-Humans/recipes.html) · [长示例](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPLEX-EXAMPLES.md)

## 它不能告诉你什么

- **“没有找到慢文本”不是证明。**它只说明构造出来的文本在这里跑得够快。
- **测试在 JavaScript 里运行。**对另外七种语言，它运行一个等价的正则并说明这一点。如果 JavaScript 无法运行，你仍然能得到解释。
- **它不知道你的本意。**它只说正则做了什么，对不对由你判断。

[与 Regex101 的公平比较](https://othmaneblial.github.io/Regex-For-Humans/regex101-alternative/) · [兼容性](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/COMPATIBILITY.md) · [安全模型](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/docs/SECURITY_MODEL.md)

---

<div align="center">

**它帮你读懂了卡住你的正则吗？ [点个 Star](https://github.com/OthmaneBlial/Regex-For-Humans)，让更多人找到它。**

[参与贡献](https://github.com/OthmaneBlial/Regex-For-Humans/blob/main/CONTRIBUTING.md) · [更新日志](../../CHANGELOG.md) · [安全](../../SECURITY.md) · [MIT](../../LICENSE)

</div>
