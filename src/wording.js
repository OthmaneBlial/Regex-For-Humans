/** Words for one reading language. The sentence structure lives in reading-words.js.
 * @typedef {{one: string, many: string}} Noun
 * @typedef {'whole'|'starts'|'ends'|'finds'|'line'|'lineStart'|'lineEnd'} Lead
 * @typedef {'contain'|'not contain'|'start with'|'not start with'} Condition
 * @typedef {object} Wording
 * @property {Record<string, Noun>} nouns
 * @property {Record<string, string>} positions
 * @property {Record<string, string>} members Class members, without an article where possible.
 * @property {Record<string, string>} names Invisible characters, without an article.
 * @property {(name: string) => string} named One invisible character.
 * @property {Record<string, Noun>} properties
 * @property {(name: string, negative: boolean) => Noun} property
 * @property {(name: string) => Noun} script
 * @property {string} never
 * @property {(items: string[]) => string} or
 * @property {(items: string[]) => string} and
 * @property {(from: string, to: string) => string} range
 * @property {(from: string, to: string) => Noun} digitRange
 * @property {(from: string, to: string) => string} number
 * @property {string} wholeNumber
 * @property {(list: string, literals: boolean) => Noun} oneOf
 * @property {(list: string) => Noun} noneOf
 * @property {(operation: string, members: string[], negative: boolean) => Noun} set
 * @property {(list: string) => Noun} strings
 * @property {(count: number) => string} symbols
 * @property {{plain: Noun, lines: Noun}} dot
 * @property {{plain: string, lines: string}} anyText
 * @property {string} orNothing
 * @property {string} shortest
 * @property {string} lazy
 * @property {(noun: Noun) => string} optional
 * @property {(text: string, name: string|undefined) => string} optionalLiteral
 * @property {(text: string) => string} optionalGroup
 * @property {(many: string) => string} zeroOrMore
 * @property {(many: string) => string} oneOrMore
 * @property {(text: string) => string} zeroOrMoreOf
 * @property {(text: string) => string} oneOrMoreOf
 * @property {(count: string, many: string) => string} exactly
 * @property {(min: string, many: string) => string} atLeast
 * @property {(max: string, many: string) => string} upTo
 * @property {(min: string, max: string, many: string) => string} between
 * @property {(kind: string, min: string, max: string) => string} times
 * @property {(text: string, times: string) => string} literalTimes
 * @property {(times: string) => string} repeated
 * @property {string} repeatedOptional
 * @property {(group: string) => string} sameAs
 * @property {string} unmatchedGroup
 * @property {(unicode: boolean) => string} wordNote
 * @property {(name: string) => string} as
 * @property {(texts: string[]) => string} either
 * @property {RegExp} ambiguous Text that needs parentheses inside a list of alternatives.
 * @property {(text: string) => string} first
 * @property {string} next
 * @property {(text: string, count: number, separator: string) => string} separated
 * @property {string} nextCheck
 * @property {(direction: 'ahead'|'behind', negative: boolean, text: string) => string} check
 * @property {(text: string, place: string) => string} at
 * @property {(text: string, from: string, to: string) => string} fromTo
 * @property {string} nothing
 * @property {string} anyCase
 * @property {string} exactCase
 * @property {(lead: Lead, body: string) => string} sentence
 * @property {(place: string) => string} findsPlace
 * @property {Record<'emptyLine'|'emptyText'|'emptySpot', string>} empty
 * @property {(condition: Condition, bodies: string[]) => string} must
 * @property {(conditions: string[]) => string} onlyConditions
 * @property {(body: string, conditions: string[]) => string} withConditions
 * @property {string} ignoringCase
 * @property {string} fullStop
 * @property {(count: number, more: boolean) => string} parts
 * @property {(count: number) => string} choices
 * @property {(count: number) => string} steps
 * @property {(kind: string, detail: string) => string} opening
 * @property {(kind: 'check'|'capture'|'group'|'choice') => string} closing
 * @property {string} orBranch
 * @property {string} otherwise
 * @property {(group: string, yes: string, no: string) => string} conditional
 * @property {string} possessive
 * @property {(group: string) => string} again
 * @property {Record<string, string>} special
 * @property {Record<string, (label: string, syntax: string) => string>} notes
 * @property {{slow: (length: string, time: number|null, long: boolean) => string, partly: string, cause: (part: string) => string, measured: string, fixed: (texts: string, time: number) => string, noFix: string, safe: (attacks: number) => string, linear: (label: string) => string, unknown: string}} speed
 * @property {{same: (texts: string) => string, different: (count: number) => string, unknown: string}} compare
 */

/** @param {string[]} items @param {string} word @param {string} [comma] */
const list = (items, word, comma = ", ") =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(comma)}${word}${items.at(-1)}`;

/** @param {number} milliseconds */
const duration = (milliseconds) =>
  milliseconds >= 1000
    ? `${(milliseconds / 1000).toFixed(1)} s`
    : milliseconds < 1
      ? "< 1 ms"
      : `${Math.round(milliseconds)} ms`;

/** @type {Wording} */
const en = {
  nouns: {
    digit: { one: "a digit", many: "digits" },
    "not digit": { one: "a character that isn’t a digit", many: "characters that aren’t digits" },
    "hex digit": { one: "a hex digit (0–9, a–f, A–F)", many: "hex digits (0–9, a–f, A–F)" },
    "uppercase letter": { one: "an uppercase letter (A–Z)", many: "uppercase letters (A–Z)" },
    "lowercase letter": { one: "a lowercase letter (a–z)", many: "lowercase letters (a–z)" },
    letter: { one: "a letter (a–z or A–Z)", many: "letters (a–z or A–Z)" },
    "letter, either case": {
      one: "a letter (a–z, either case)",
      many: "letters (a–z, either case)",
    },
    "letter or digit": {
      one: "a letter or digit (a–z, A–Z, 0–9)",
      many: "letters or digits (a–z, A–Z, 0–9)",
    },
    word: {
      one: "a word character (a–z, A–Z, 0–9 or _)",
      many: "word characters (a–z, A–Z, 0–9 or _)",
    },
    "unicode word": {
      one: "a word character (a letter or digit in any language, or _)",
      many: "word characters (letters and digits in any language, or _)",
    },
    "not word": {
      one: "a character other than a–z, A–Z, 0–9 or _",
      many: "characters other than a–z, A–Z, 0–9 or _",
    },
    "not unicode word": {
      one: "a character that isn’t a letter, digit or _ in any language",
      many: "characters that aren’t letters, digits or _ in any language",
    },
    space: { one: "a whitespace character", many: "whitespace characters" },
    "not space": { one: "a non-whitespace character", many: "non-whitespace characters" },
    "path segment character": {
      one: 'a character other than "/", "\\", NUL or a line break',
      many: 'characters other than "/", "\\", NUL or line breaks',
    },
    "empty character class": {
      one: "an empty class that never matches",
      many: "an empty class that never matches",
    },
  },
  positions: {
    start: "the start of the text",
    end: "the end of the text",
    "line start": "the start of a line",
    "line end": "the end of a line",
    "word start": "the start of a word",
    "word end": "the end of a word",
    "word boundary": "the edge of a word",
    "not word boundary": "a spot that isn’t the edge of a word",
  },
  members: {
    digit: "0–9",
    "not digit": "any non-digit",
    word: "a–z, A–Z, 0–9, _",
    "unicode word": "word characters in any language",
    "not word": "any non-word character",
    "not unicode word": "any non-word character",
    space: "whitespace",
    "not space": "any non-whitespace character",
  },
  names: { " ": "space", "\t": "tab", "\n": "newline", "\r": "carriage return" },
  named: (name) => `a ${name}`,
  properties: {
    emoji: { one: "an emoji", many: "emoji" },
    letter: { one: "a letter in any language", many: "letters in any language" },
    uppercase: {
      one: "an uppercase letter in any language",
      many: "uppercase letters in any language",
    },
    lowercase: {
      one: "a lowercase letter in any language",
      many: "lowercase letters in any language",
    },
    number: { one: "a number in any script", many: "numbers in any script" },
    digit: { one: "a digit in any script", many: "digits in any script" },
    punctuation: { one: "a punctuation mark", many: "punctuation marks" },
  },
  script: (name) => ({ one: `a ${name} character`, many: `${name} characters` }),
  never: "a check that always fails",
  property: (name, negative) => ({
    one: `a character ${negative ? "without" : "with"} the Unicode property ${name}`,
    many: `characters ${negative ? "without" : "with"} the Unicode property ${name}`,
  }),
  or: (items) => list(items, " or "),
  and: (items) => list(items, " and "),
  range: (from, to) => `${from} to ${to}`,
  digitRange: (from, to) => ({
    one: `a digit from ${from} to ${to}`,
    many: `digits from ${from} to ${to}`,
  }),
  number: (from, to) => `a number from ${from} to ${to}`,
  wholeNumber: "a whole number without leading zeros",
  oneOf: (text, literals) => ({
    one: literals ? text : `one character from ${text}`,
    many: `characters from ${text}`,
  }),
  noneOf: (text) => ({
    one: `any character except ${text}`,
    many: `characters other than ${text}`,
  }),
  set: (operation, members, negative) => {
    if (operation === "intersection" && members.length && !negative) {
      const both = members.join(" that is also ");
      return { one: both, many: `of ${both}` };
    }
    const set = members.length
      ? operation === "subtraction"
        ? `${members[0]} but not ${list(members.slice(1), " or ")}`
        : `the ${operation} of ${members.join(" and ")}`
      : "the empty set";
    const text = negative ? `the complement of ${set}` : set;
    return operation === "subtraction" && members.length && !negative
      ? { one: text, many: `of ${text}` }
      : { one: `a member of ${text}`, many: `members of ${text}` };
  },
  strings: (text) => ({ one: text, many: `of ${text}` }),
  symbols: (count) => `${count} symbols`,
  dot: {
    plain: { one: "any character except a line break", many: "characters (no line breaks)" },
    lines: {
      one: "any character, even a line break",
      many: "characters of any kind, even line breaks",
    },
  },
  anyText: { plain: "any text on one line", lines: "any text, even across lines" },
  orNothing: " (or nothing)",
  shortest: ", as short as possible",
  lazy: ", as few as possible",
  optional: ({ one }) =>
    /^(?:an? |")/u.test(one) ? `an optional ${one.replace(/^an? /u, "")}` : `optionally ${one}`,
  optionalLiteral: (text, name) => `an optional ${name ?? text.replace(/^the /u, "")}`,
  optionalGroup: (text) => `optionally ${text}`,
  zeroOrMore: (many) => `zero or more ${many}`,
  oneOrMore: (many) => `one or more ${many}`,
  zeroOrMoreOf: (text) => `zero or more of ${text}`,
  oneOrMoreOf: (text) => `one or more of ${text}`,
  exactly: (count, many) => `${count} ${many}`,
  atLeast: (min, many) => `${min} or more ${many}`,
  upTo: (max, many) => `up to ${max} ${many}`,
  between: (min, max, many) => `${min} to ${max} ${many}`,
  times: (kind, min, max) =>
    ({
      zeroOrMore: "zero or more times",
      oneOrMore: "one or more times",
      optional: "optional",
      atLeast: `${min} or more times`,
      upTo: `up to ${max} times`,
      between: `${min} to ${max} times`,
      once: "once",
      exactly: `${min} times`,
      written: `with the count ${min}`,
    })[kind] ?? "",
  literalTimes: (text, times) => `${text} ${times}`,
  repeated: (times) => `, repeated ${times}`,
  repeatedOptional: ", optional",
  sameAs: (group) => `the same text as group ${group}`,
  unmatchedGroup: " (nothing, if it didn’t match)",
  wordNote: (unicode) =>
    unicode
      ? " (words are made of letters, digits and _ in any language)"
      : " (words are made of a–z, A–Z, 0–9 and _)",
  as: (name) => ` as ${name}`,
  either: (texts) => `either ${list(texts, " or ")}`,
  ambiguous: /, then |(?<!one| zero| \d) or |^either /u,
  first: (text) => `a spot ${text}`,
  next: ", then ",
  separated: (text, count, separator) => `${text}, ${count} times, separated by ${separator}`,
  nextCheck: ", ",
  check: (direction, negative, text) =>
    `${negative ? "not " : ""}${direction === "ahead" ? "followed" : "preceded"} by ${text}`,
  at: (text, place) => `${text} at ${place}`,
  fromTo: (text, from, to) => `${text} from ${from} to ${to}`,
  nothing: "nothing",
  anyCase: " (ignoring case)",
  exactCase: " (exact case)",
  sentence: (lead, body) =>
    ({
      whole: `The whole text must be ${body}`,
      starts: `The text must start with ${body}`,
      ends: `The text must end with ${body}`,
      finds: `Finds ${body}`,
      line: `Finds a whole line of: ${body}`,
      lineStart: `Finds, at the start of a line: ${body}`,
      lineEnd: `Finds, at the end of a line: ${body}`,
    })[lead],
  findsPlace: (place) => `Finds ${place}.`,
  empty: {
    emptyLine: "Finds an empty line.",
    emptyText: "Only empty text matches.",
    emptySpot: "Matches an empty spot anywhere.",
  },
  must: (condition, bodies) => `must ${condition} ${list(bodies, " and ")}`,
  onlyConditions: (conditions) => `The text ${conditions.join("; it ")}`,
  withConditions: (body, conditions) => [body, ...conditions].join("; it "),
  ignoringCase: ", ignoring case",
  fullStop: ".",
  parts: (count, more) =>
    `${count}${more ? " more" : ""} ${count === 1 ? "part" : "parts"}, explained below`,
  choices: (count) => `one of ${count} alternatives`,
  steps: (count) => `a group of ${count} parts`,
  opening: (kind, detail) =>
    ({
      ahead: "check that what comes next is:",
      "not ahead": "check that what comes next is not:",
      behind: "check that what comes before is:",
      "not behind": "check that what comes before is not:",
      named: `capture as ${detail}:`,
      numbered: `capture as group ${detail}:`,
      flags: `group with the flags ${detail}:`,
      group: "group:",
      atomic: "group that is never retried:",
      condition: `if group ${detail} matched:`,
      ahead_condition: "if what comes next is:",
    })[kind] ?? "",
  closing: (kind) => `end of ${kind}`,
  orBranch: "or",
  otherwise: "otherwise",
  conditional: (group, yes, no) => `if group ${group} matched ${yes}, otherwise ${no}`,
  possessive: ", never given back",
  again: (group) =>
    group === "0" ? "the whole pattern again" : `the pattern of group ${group} again`,
  special: {
    "ignore case on": "from here on, ignore case",
    "flags on": "from here on, other flags apply",
    comment: "a comment",
    "last match end": "the spot where the last match ended",
    keep: "the spot where the reported match starts",
    "line break": "a line break",
    grapheme: "one visible character, such as an emoji with its modifiers",
    "end, before a final line break": "the end of the text, or just before a final line break",
    "engine instruction": "an instruction for the regex engine",
    "engine setting": "an engine setting",
    "flag i": "ignore case",
    "flag -i": "case matters again",
    "flag m": "^ and $ work on every line",
    "flag s": "the dot also matches line breaks",
    "flag x": "spaces and # comments in the pattern are ignored",
    "flag U": "repetitions take as little as possible",
    "flag n": "plain groups are not captured",
    "flag a": "\\d, \\w and \\s match ASCII only",
    "flag other": "another engine option",
  },
  speed: {
    slow: (length, time, long) =>
      time === null
        ? `${long ? "Slow on long texts" : "Slow"}: on a text of ${length} characters, this regex was still running after 1 second.`
        : `${long ? "Slow on long texts" : "Slow"}: a text of ${length} characters keeps this regex busy for ${duration(time)}.`,
    cause: (part) => `The cause is ${part}: the engine tries the same characters again and again.`,
    measured: "Measured in JavaScript. The time in your own engine can differ.",
    fixed: (texts, time) =>
      `This version found the same thing in ${texts} test texts, and reads the slow text in ${duration(time)}.`,
    partly: "It is faster, but a longer text can still slow it down.",
    noFix:
      "No tested fix found. Make neighbouring repeated parts unable to match the same characters, or limit the length of the text.",
    safe: (attacks) =>
      attacks
        ? `No slow text found: ${attacks} attacks tried, up to 25,000 characters. This is a test, not a proof.`
        : "Nothing here repeats often enough to slow this regex down.",
    linear: (label) =>
      `${label} reads any text in a time that grows with its length, so this regex cannot freeze it.`,
    unknown: "The speed of this regex could not be tested here.",
  },
  compare: {
    same: (texts) => `No difference found in ${texts} test texts. This is a test, not a proof.`,
    different: (count) => `${count === 1 ? "1 text shows" : `${count} texts show`} a difference.`,
    unknown: "These two regexes could not be compared here.",
  },
  notes: {
    wildDot: () => "This dot matches any character, not only a dot. Write \\. for a real dot.",
    looseChoice: () =>
      "^ applies only to the first choice and $ only to the last one. Group the choices to check the whole text.",
    wideRange: (syntax) => `${syntax} also matches [ \\ ] ^ _ and the backtick. Write A-Za-z.`,
    digitRange: (syntax, range) => `${syntax} matches one digit, not a number in ${range}.`,
    wordsInClass: (syntax) =>
      `${syntax} matches one character, not one of the words. Use (?:…) for words.`,
    notSupported: (label, syntax) => `${label} does not support ${syntax}.`,
    lateFlags: (label, syntax) => `${label} only accepts ${syntax} at the start of a pattern.`,
    pythonZ: () => `\\z needs Python 3.14 or newer.`,
    python311: () => `Possessive and atomic groups need Python 3.11 or newer.`,
    unicodeDigits: (label) =>
      `In ${label}, \\d also matches digits from other scripts, such as Arabic digits.`,
    rubyLines: () => `In Ruby, ^ and $ match at every line. Use \\A and \\z to check a whole text.`,
    dollarNewline: (label, syntax) =>
      `In ${label}, $ also matches before a final line break. Use ${syntax} for a strict end.`,
    endNewline: (label) =>
      `In ${label}, \\Z also matches before a final line break. Use \\z for a strict end.`,
    lookbehindFixed: (label) => `${label} needs a lookbehind whose length never varies.`,
    lookbehindBounded: (label) => `${label} needs a lookbehind with a maximum length.`,
    loopCaptures: () =>
      "When a group sits inside a repetition, its value can differ in JavaScript.",
    balancing: () => `This is a .NET balancing group. It counts nested openings and closings.`,
    translated: (label) =>
      `This is a ${label} pattern. The tests run in your JavaScript engine on an equivalent pattern.`,
    untestable: (label) =>
      `JavaScript cannot run this ${label} pattern, so it can be read here but not tested.`,
  },
};

/** @type {Wording} */
const fr = {
  nouns: {
    digit: { one: "un chiffre", many: "chiffres" },
    "not digit": {
      one: "un caractère qui n’est pas un chiffre",
      many: "caractères qui ne sont pas des chiffres",
    },
    "hex digit": {
      one: "un chiffre hexadécimal (0–9, a–f, A–F)",
      many: "chiffres hexadécimaux (0–9, a–f, A–F)",
    },
    "uppercase letter": { one: "une majuscule (A–Z)", many: "majuscules (A–Z)" },
    "lowercase letter": { one: "une minuscule (a–z)", many: "minuscules (a–z)" },
    letter: { one: "une lettre (a–z ou A–Z)", many: "lettres (a–z ou A–Z)" },
    "letter, either case": {
      one: "une lettre (a–z, majuscule ou minuscule)",
      many: "lettres (a–z, majuscules ou minuscules)",
    },
    "letter or digit": {
      one: "une lettre ou un chiffre (a–z, A–Z, 0–9)",
      many: "lettres ou chiffres (a–z, A–Z, 0–9)",
    },
    word: {
      one: "un caractère de mot (a–z, A–Z, 0–9 ou _)",
      many: "caractères de mot (a–z, A–Z, 0–9 ou _)",
    },
    "unicode word": {
      one: "un caractère de mot (lettre ou chiffre de toute langue, ou _)",
      many: "caractères de mot (lettres et chiffres de toute langue, ou _)",
    },
    "not word": {
      one: "un caractère autre que a–z, A–Z, 0–9 ou _",
      many: "caractères autres que a–z, A–Z, 0–9 ou _",
    },
    "not unicode word": {
      one: "un caractère qui n’est ni une lettre, ni un chiffre, ni _",
      many: "caractères qui ne sont ni des lettres, ni des chiffres, ni _",
    },
    space: { one: "un caractère d’espacement", many: "caractères d’espacement" },
    "not space": {
      one: "un caractère autre qu’un espacement",
      many: "caractères autres que des espacements",
    },
    "path segment character": {
      one: 'un caractère autre que "/", "\\", NUL ou un saut de ligne',
      many: 'caractères autres que "/", "\\", NUL ou un saut de ligne',
    },
    "empty character class": {
      one: "une classe vide qui ne correspond jamais",
      many: "une classe vide qui ne correspond jamais",
    },
  },
  positions: {
    start: "le début du texte",
    end: "la fin du texte",
    "line start": "le début d’une ligne",
    "line end": "la fin d’une ligne",
    "word start": "le début d’un mot",
    "word end": "la fin d’un mot",
    "word boundary": "le bord d’un mot",
    "not word boundary": "un endroit qui n’est pas le bord d’un mot",
  },
  members: {
    digit: "0–9",
    "not digit": "tout sauf un chiffre",
    word: "a–z, A–Z, 0–9, _",
    "unicode word": "les caractères de mot de toute langue",
    "not word": "tout sauf un caractère de mot",
    "not unicode word": "tout sauf un caractère de mot",
    space: "les espacements",
    "not space": "tout sauf un espacement",
  },
  names: { " ": "espace", "\t": "tabulation", "\n": "saut de ligne", "\r": "retour chariot" },
  named: (name) =>
    `${name === "saut de ligne" || name === "retour chariot" ? "un" : "une"} ${name}`,
  properties: {
    emoji: { one: "un emoji", many: "emojis" },
    letter: { one: "une lettre de toute langue", many: "lettres de toute langue" },
    uppercase: { one: "une majuscule de toute langue", many: "majuscules de toute langue" },
    lowercase: { one: "une minuscule de toute langue", many: "minuscules de toute langue" },
    number: { one: "un nombre de toute écriture", many: "nombres de toute écriture" },
    digit: { one: "un chiffre de toute écriture", many: "chiffres de toute écriture" },
    punctuation: { one: "un signe de ponctuation", many: "signes de ponctuation" },
  },
  script: (name) => ({
    one: `un caractère de l’écriture ${name}`,
    many: `caractères de l’écriture ${name}`,
  }),
  never: "un contrôle qui échoue toujours",
  property: (name, negative) => ({
    one: `un caractère ${negative ? "sans" : "avec"} la propriété Unicode ${name}`,
    many: `caractères ${negative ? "sans" : "avec"} la propriété Unicode ${name}`,
  }),
  or: (items) => list(items, " ou "),
  and: (items) => list(items, " et "),
  range: (from, to) => `de ${from} à ${to}`,
  digitRange: (from, to) => ({
    one: `un chiffre de ${from} à ${to}`,
    many: `chiffres de ${from} à ${to}`,
  }),
  number: (from, to) => `un nombre de ${from} à ${to}`,
  wholeNumber: "un nombre entier sans zéro au début",
  oneOf: (text, literals) => ({
    one: literals ? text : `un caractère parmi ${text}`,
    many: `caractères parmi ${text}`,
  }),
  noneOf: (text) => ({
    one: `tout caractère sauf ${text}`,
    many: `caractères autres que ${text}`,
  }),
  set: (operation, members, negative) => {
    if (operation === "intersection" && members.length && !negative) {
      const both = members.join(" qui est aussi ");
      return { one: both, many: `fois ${both}` };
    }
    const set = members.length
      ? operation === "subtraction"
        ? `${members[0]} mais pas ${list(members.slice(1), " ou ")}`
        : `${operation === "union" ? "l’union" : "l’intersection"} de ${members.join(" et ")}`
      : "l’ensemble vide";
    const text = negative ? `tout sauf ${set}` : set;
    return operation === "subtraction" && members.length && !negative
      ? { one: text, many: `fois ${text}` }
      : { one: `un caractère de : ${text}`, many: `caractères de : ${text}` };
  },
  strings: (text) => ({ one: text, many: `fois ${text}` }),
  symbols: (count) => `${count} symboles`,
  dot: {
    plain: {
      one: "n’importe quel caractère sauf un saut de ligne",
      many: "caractères (sans saut de ligne)",
    },
    lines: {
      one: "n’importe quel caractère, même un saut de ligne",
      many: "caractères quelconques, même des sauts de ligne",
    },
  },
  anyText: {
    plain: "n’importe quel texte sur une ligne",
    lines: "n’importe quel texte, même sur plusieurs lignes",
  },
  orNothing: " (ou rien)",
  shortest: ", le plus court possible",
  lazy: ", le moins possible",
  optional: ({ one }) => `éventuellement ${one}`,
  optionalLiteral: (text, name) => `éventuellement ${name ? fr.named(name) : text}`,
  optionalGroup: (text) => `éventuellement ${text}`,
  zeroOrMore: (many) => `0 ou plusieurs ${many}`,
  oneOrMore: (many) => `1 ou plusieurs ${many}`,
  zeroOrMoreOf: (text) => `0 ou plusieurs fois ${text}`,
  oneOrMoreOf: (text) => `1 ou plusieurs fois ${text}`,
  exactly: (count, many) => `${count} ${many}`,
  atLeast: (min, many) => `au moins ${min} ${many}`,
  upTo: (max, many) => `au plus ${max} ${many}`,
  between: (min, max, many) => `${min} à ${max} ${many}`,
  times: (kind, min, max) =>
    ({
      zeroOrMore: "0 ou plusieurs fois",
      oneOrMore: "1 ou plusieurs fois",
      optional: "facultatif",
      atLeast: `au moins ${min} fois`,
      upTo: `au plus ${max} fois`,
      between: `${min} à ${max} fois`,
      once: "une fois",
      exactly: `${min} fois`,
      written: `selon le nombre ${min}`,
    })[kind] ?? "",
  literalTimes: (text, times) => `${text} ${times}`,
  repeated: (times) => `, répété ${times}`,
  repeatedOptional: ", facultatif",
  sameAs: (group) => `le même texte que le groupe ${group}`,
  unmatchedGroup: " (rien, s’il n’a pas correspondu)",
  wordNote: (unicode) =>
    unicode
      ? " (un mot se compose de lettres et chiffres de toute langue, et de _)"
      : " (un mot se compose de a–z, A–Z, 0–9 et _)",
  as: (name) => ` sous le nom ${name}`,
  either: (texts) => (texts.length < 2 ? texts.join("") : `soit ${texts.join(", soit ")}`),
  ambiguous: /, puis |, soit |(?<!\d) ou |^soit /u,
  first: (text) => `un endroit ${text}`,
  next: ", puis ",
  separated: (text, count, separator) => `${text}, ${count} fois, séparés par ${separator}`,
  nextCheck: ", ",
  check: (direction, negative, text) =>
    `${negative ? "non " : ""}${direction === "ahead" ? "suivi" : "précédé"} par ${text}`,
  // A phrase may start with the mark that links it to the regex.
  at: (text, place) =>
    `${text} ${place.replace(/^([\ue000-\uf8fe]?)le /u, "$1au ").replace(/^([\ue000-\uf8fe]?)la /u, "$1à la ")}`,
  fromTo: (text, from, to) => `${text} entre ${from} et ${to}`,
  nothing: "rien",
  anyCase: " (majuscules ou minuscules)",
  exactCase: " (casse exacte)",
  sentence: (lead, body) =>
    ({
      whole: `Le texte entier doit être : ${body}`,
      starts: `Le texte doit commencer par : ${body}`,
      ends: `Le texte doit finir par : ${body}`,
      finds: `Trouve ${body}`,
      line: `Trouve une ligne entière : ${body}`,
      lineStart: `Trouve, au début d’une ligne : ${body}`,
      lineEnd: `Trouve, à la fin d’une ligne : ${body}`,
    })[lead],
  findsPlace: (place) => `Trouve ${place}.`,
  empty: {
    emptyLine: "Trouve une ligne vide.",
    emptyText: "Seul un texte vide correspond.",
    emptySpot: "Correspond à un endroit vide, n’importe où.",
  },
  must: (condition, bodies) =>
    `${
      {
        contain: "doit contenir",
        "not contain": "ne doit pas contenir",
        "start with": "doit commencer par",
        "not start with": "ne doit pas commencer par",
      }[condition]
    } ${list(bodies, " et ")}`,
  onlyConditions: (conditions) => `Le texte ${conditions.join(" ; il ")}`,
  withConditions: (body, conditions) => [body, ...conditions].join(" ; il "),
  ignoringCase: ", sans tenir compte de la casse",
  fullStop: ".",
  parts: (count, more) =>
    `${count} ${count === 1 ? "partie" : "parties"}${more ? " de plus" : ""}, ${count === 1 ? "expliquée" : "expliquées"} ci-dessous`,
  choices: (count) => `une de ${count} possibilités`,
  steps: (count) => `un groupe de ${count} parties`,
  opening: (kind, detail) =>
    ({
      ahead: "vérifie que la suite est :",
      "not ahead": "vérifie que la suite n’est pas :",
      behind: "vérifie que ce qui précède est :",
      "not behind": "vérifie que ce qui précède n’est pas :",
      named: `capture sous le nom ${detail} :`,
      numbered: `capture dans le groupe ${detail} :`,
      flags: `groupe avec les options ${detail} :`,
      group: "groupe :",
      atomic: "groupe jamais réessayé :",
      condition: `si le groupe ${detail} a correspondu :`,
      ahead_condition: "si la suite est :",
    })[kind] ?? "",
  closing: (kind) =>
    ({
      check: "fin de la vérification",
      capture: "fin de la capture",
      group: "fin du groupe",
      choice: "fin du choix",
    })[kind],
  orBranch: "ou",
  otherwise: "sinon",
  conditional: (group, yes, no) => `si le groupe ${group} a correspondu ${yes}, sinon ${no}`,
  possessive: ", jamais rendu",
  again: (group) =>
    group === "0" ? "le motif entier à nouveau" : `le motif du groupe ${group} à nouveau`,
  special: {
    "ignore case on": "à partir d’ici, ignore la casse",
    "flags on": "à partir d’ici, d’autres options s’appliquent",
    comment: "un commentaire",
    "last match end": "l’endroit où la dernière correspondance s’est arrêtée",
    keep: "l’endroit où commence la correspondance renvoyée",
    "line break": "un saut de ligne",
    grapheme: "un caractère visible, comme un emoji avec ses modificateurs",
    "end, before a final line break": "la fin du texte, ou juste avant un dernier saut de ligne",
    "engine instruction": "une instruction pour le moteur de regex",
    "engine setting": "un réglage du moteur",
    "flag i": "ignore la casse",
    "flag -i": "la casse compte à nouveau",
    "flag m": "^ et $ s’appliquent à chaque ligne",
    "flag s": "le point accepte aussi les sauts de ligne",
    "flag x": "les espaces et commentaires # du motif sont ignorés",
    "flag U": "les répétitions prennent le moins possible",
    "flag n": "les groupes simples ne sont pas capturés",
    "flag a": "\\d, \\w et \\s se limitent à l’ASCII",
    "flag other": "une autre option du moteur",
  },
  speed: {
    slow: (length, time, long) =>
      time === null
        ? `${long ? "Lente sur les longs textes" : "Lente"} : sur un texte de ${length} caractères, cette regex tournait encore après 1 seconde.`
        : `${long ? "Lente sur les longs textes" : "Lente"} : un texte de ${length} caractères occupe cette regex pendant ${duration(time)}.`,
    cause: (part) =>
      `La cause est ${part} : le moteur essaie encore et encore les mêmes caractères.`,
    measured: "Mesuré en JavaScript. Le temps peut différer dans ton moteur.",
    fixed: (texts, time) =>
      `Cette version trouve la même chose dans ${texts} textes de test et lit le texte lent en ${duration(time)}.`,
    partly: "Elle est plus rapide, mais un texte plus long peut encore la ralentir.",
    noFix:
      "Aucune correction testée. Fais en sorte que deux parties répétées voisines n’acceptent pas les mêmes caractères, ou limite la longueur du texte.",
    safe: (attacks) =>
      attacks
        ? `Aucun texte lent trouvé : ${attacks} attaques essayées, jusqu’à 25 000 caractères. C’est un test, pas une preuve.`
        : "Rien ne se répète assez ici pour ralentir cette regex.",
    linear: (label) =>
      `${label} lit tout texte en un temps proportionnel à sa longueur : cette regex ne peut pas le bloquer.`,
    unknown: "La vitesse de cette regex n’a pas pu être testée ici.",
  },
  compare: {
    same: (texts) =>
      `Aucune différence trouvée dans ${texts} textes de test. C’est un test, pas une preuve.`,
    different: (count) =>
      `${count === 1 ? "1 texte montre" : `${count} textes montrent`} une différence.`,
    unknown: "Ces deux regex n’ont pas pu être comparées ici.",
  },
  notes: {
    wildDot: () =>
      "Ce point accepte n’importe quel caractère, pas seulement un point. Écris \\. pour un vrai point.",
    looseChoice: () =>
      "^ ne concerne que le premier choix et $ que le dernier. Groupe les choix pour vérifier tout le texte.",
    wideRange: (syntax) => `${syntax} accepte aussi [ \\ ] ^ _ et l’accent grave. Écris A-Za-z.`,
    digitRange: (syntax, range) =>
      `${syntax} accepte un seul chiffre, pas un nombre dans ${range}.`,
    wordsInClass: (syntax) =>
      `${syntax} accepte un seul caractère, pas un des mots. Utilise (?:…) pour des mots.`,
    notSupported: (label, syntax) => `${label} n’accepte pas ${syntax}.`,
    lateFlags: (label, syntax) => `${label} n’accepte ${syntax} qu’au début du motif.`,
    pythonZ: () => `\\z demande Python 3.14 ou plus récent.`,
    python311: () => `Les groupes possessifs et atomiques demandent Python 3.11 ou plus récent.`,
    unicodeDigits: (label) =>
      `En ${label}, \\d accepte aussi les chiffres d’autres écritures, comme les chiffres arabes.`,
    rubyLines: () =>
      `En Ruby, ^ et $ s’appliquent à chaque ligne. Utilise \\A et \\z pour vérifier tout le texte.`,
    dollarNewline: (label, syntax) =>
      `En ${label}, $ accepte aussi un dernier saut de ligne. Utilise ${syntax} pour une fin stricte.`,
    endNewline: (label) =>
      `En ${label}, \\Z accepte aussi un dernier saut de ligne. Utilise \\z pour une fin stricte.`,
    lookbehindFixed: (label) => `${label} exige un regard en arrière de longueur fixe.`,
    lookbehindBounded: (label) => `${label} exige un regard en arrière de longueur limitée.`,
    loopCaptures: () =>
      "Quand un groupe est dans une répétition, sa valeur peut différer en JavaScript.",
    balancing: () =>
      `C’est un groupe d’équilibrage .NET. Il compte les ouvertures et fermetures imbriquées.`,
    translated: (label) =>
      `C’est un motif ${label}. Les tests tournent dans ton moteur JavaScript, sur un motif équivalent.`,
    untestable: (label) =>
      `JavaScript ne peut pas exécuter ce motif ${label} : on peut le lire ici, pas le tester.`,
  },
};

/** @type {Wording} */
const es = {
  nouns: {
    digit: { one: "un dígito", many: "dígitos" },
    "not digit": { one: "un carácter que no es un dígito", many: "caracteres que no son dígitos" },
    "hex digit": {
      one: "un dígito hexadecimal (0–9, a–f, A–F)",
      many: "dígitos hexadecimales (0–9, a–f, A–F)",
    },
    "uppercase letter": { one: "una mayúscula (A–Z)", many: "mayúsculas (A–Z)" },
    "lowercase letter": { one: "una minúscula (a–z)", many: "minúsculas (a–z)" },
    letter: { one: "una letra (a–z o A–Z)", many: "letras (a–z o A–Z)" },
    "letter, either case": {
      one: "una letra (a–z, mayúscula o minúscula)",
      many: "letras (a–z, mayúsculas o minúsculas)",
    },
    "letter or digit": {
      one: "una letra o un dígito (a–z, A–Z, 0–9)",
      many: "letras o dígitos (a–z, A–Z, 0–9)",
    },
    word: {
      one: "un carácter de palabra (a–z, A–Z, 0–9 o _)",
      many: "caracteres de palabra (a–z, A–Z, 0–9 o _)",
    },
    "unicode word": {
      one: "un carácter de palabra (letra o dígito de cualquier idioma, o _)",
      many: "caracteres de palabra (letras y dígitos de cualquier idioma, o _)",
    },
    "not word": {
      one: "un carácter distinto de a–z, A–Z, 0–9 o _",
      many: "caracteres distintos de a–z, A–Z, 0–9 o _",
    },
    "not unicode word": {
      one: "un carácter que no es letra, dígito ni _",
      many: "caracteres que no son letras, dígitos ni _",
    },
    space: { one: "un carácter de espacio", many: "caracteres de espacio" },
    "not space": {
      one: "un carácter que no es un espacio",
      many: "caracteres que no son espacios",
    },
    "path segment character": {
      one: 'un carácter distinto de "/", "\\", NUL o un salto de línea',
      many: 'caracteres distintos de "/", "\\", NUL o un salto de línea',
    },
    "empty character class": {
      one: "una clase vacía que nunca coincide",
      many: "una clase vacía que nunca coincide",
    },
  },
  positions: {
    start: "el inicio del texto",
    end: "el final del texto",
    "line start": "el inicio de una línea",
    "line end": "el final de una línea",
    "word start": "el inicio de una palabra",
    "word end": "el final de una palabra",
    "word boundary": "el borde de una palabra",
    "not word boundary": "un punto que no es el borde de una palabra",
  },
  members: {
    digit: "0–9",
    "not digit": "todo menos un dígito",
    word: "a–z, A–Z, 0–9, _",
    "unicode word": "caracteres de palabra de cualquier idioma",
    "not word": "todo menos un carácter de palabra",
    "not unicode word": "todo menos un carácter de palabra",
    space: "espacios",
    "not space": "todo menos un espacio",
  },
  names: { " ": "espacio", "\t": "tabulación", "\n": "salto de línea", "\r": "retorno de carro" },
  named: (name) => `${name === "tabulación" ? "una" : "un"} ${name}`,
  properties: {
    emoji: { one: "un emoji", many: "emojis" },
    letter: { one: "una letra de cualquier idioma", many: "letras de cualquier idioma" },
    uppercase: { one: "una mayúscula de cualquier idioma", many: "mayúsculas de cualquier idioma" },
    lowercase: { one: "una minúscula de cualquier idioma", many: "minúsculas de cualquier idioma" },
    number: { one: "un número de cualquier escritura", many: "números de cualquier escritura" },
    digit: { one: "un dígito de cualquier escritura", many: "dígitos de cualquier escritura" },
    punctuation: { one: "un signo de puntuación", many: "signos de puntuación" },
  },
  script: (name) => ({
    one: `un carácter de la escritura ${name}`,
    many: `caracteres de la escritura ${name}`,
  }),
  never: "una comprobación que siempre falla",
  property: (name, negative) => ({
    one: `un carácter ${negative ? "sin" : "con"} la propiedad Unicode ${name}`,
    many: `caracteres ${negative ? "sin" : "con"} la propiedad Unicode ${name}`,
  }),
  or: (items) => list(items, " o "),
  and: (items) => list(items, " y "),
  range: (from, to) => `de ${from} a ${to}`,
  digitRange: (from, to) => ({
    one: `un dígito de ${from} a ${to}`,
    many: `dígitos de ${from} a ${to}`,
  }),
  number: (from, to) => `un número de ${from} a ${to}`,
  wholeNumber: "un número entero sin ceros iniciales",
  oneOf: (text, literals) => ({
    one: literals ? text : `un carácter entre ${text}`,
    many: `caracteres entre ${text}`,
  }),
  noneOf: (text) => ({
    one: `cualquier carácter excepto ${text}`,
    many: `caracteres distintos de ${text}`,
  }),
  set: (operation, members, negative) => {
    if (operation === "intersection" && members.length && !negative) {
      const both = members.join(" que también es ");
      return { one: both, many: `veces ${both}` };
    }
    const set = members.length
      ? operation === "subtraction"
        ? `${members[0]} pero no ${list(members.slice(1), " o ")}`
        : `${operation === "union" ? "la unión" : "la intersección"} de ${members.join(" y ")}`
      : "el conjunto vacío";
    const text = negative ? `todo menos ${set}` : set;
    return operation === "subtraction" && members.length && !negative
      ? { one: text, many: `veces ${text}` }
      : { one: `un carácter de: ${text}`, many: `caracteres de: ${text}` };
  },
  strings: (text) => ({ one: text, many: `veces ${text}` }),
  symbols: (count) => `${count} símbolos`,
  dot: {
    plain: {
      one: "cualquier carácter salvo un salto de línea",
      many: "caracteres (sin saltos de línea)",
    },
    lines: {
      one: "cualquier carácter, incluso un salto de línea",
      many: "caracteres de cualquier tipo, incluso saltos de línea",
    },
  },
  anyText: {
    plain: "cualquier texto en una línea",
    lines: "cualquier texto, incluso en varias líneas",
  },
  orNothing: " (o nada)",
  shortest: ", lo más corto posible",
  lazy: ", lo menos posible",
  optional: ({ one }) => `opcionalmente ${one}`,
  optionalLiteral: (text, name) => `opcionalmente ${name ? es.named(name) : text}`,
  optionalGroup: (text) => `opcionalmente ${text}`,
  zeroOrMore: (many) => `0 o más ${many}`,
  oneOrMore: (many) => `1 o más ${many}`,
  zeroOrMoreOf: (text) => `0 o más veces ${text}`,
  oneOrMoreOf: (text) => `1 o más veces ${text}`,
  exactly: (count, many) => `${count} ${many}`,
  atLeast: (min, many) => `${min} o más ${many}`,
  upTo: (max, many) => `hasta ${max} ${many}`,
  between: (min, max, many) => `de ${min} a ${max} ${many}`,
  times: (kind, min, max) =>
    ({
      zeroOrMore: "0 o más veces",
      oneOrMore: "1 o más veces",
      optional: "opcional",
      atLeast: `${min} o más veces`,
      upTo: `hasta ${max} veces`,
      between: `de ${min} a ${max} veces`,
      once: "una vez",
      exactly: `${min} veces`,
      written: `según el número ${min}`,
    })[kind] ?? "",
  literalTimes: (text, times) => `${text} ${times}`,
  repeated: (times) => `, repetido ${times}`,
  repeatedOptional: ", opcional",
  sameAs: (group) => `el mismo texto que el grupo ${group}`,
  unmatchedGroup: " (nada, si no coincidió)",
  wordNote: (unicode) =>
    unicode
      ? " (una palabra se compone de letras y dígitos de cualquier idioma, y _)"
      : " (una palabra se compone de a–z, A–Z, 0–9 y _)",
  as: (name) => ` con el nombre ${name}`,
  either: (texts) => (texts.length < 2 ? texts.join("") : `o bien ${texts.join(", o bien ")}`),
  ambiguous: /, luego |, o bien |(?<!\d) o |^o bien /u,
  first: (text) => `un punto ${text}`,
  next: ", luego ",
  separated: (text, count, separator) => `${text}, ${count} veces, separados por ${separator}`,
  nextCheck: ", ",
  check: (direction, negative, text) =>
    `${negative ? "no " : ""}${direction === "ahead" ? "seguido" : "precedido"} por ${text}`,
  at: (text, place) => `${text} ${place.replace(/^([\ue000-\uf8fe]?)el /u, "$1al ")}`,
  fromTo: (text, from, to) => `${text} entre ${from} y ${to}`,
  nothing: "nada",
  anyCase: " (mayúsculas o minúsculas)",
  exactCase: " (mayúsculas y minúsculas exactas)",
  sentence: (lead, body) =>
    ({
      whole: `El texto completo debe ser: ${body}`,
      starts: `El texto debe empezar con: ${body}`,
      ends: `El texto debe terminar con: ${body}`,
      finds: `Encuentra ${body}`,
      line: `Encuentra una línea completa: ${body}`,
      lineStart: `Encuentra, al inicio de una línea: ${body}`,
      lineEnd: `Encuentra, al final de una línea: ${body}`,
    })[lead],
  findsPlace: (place) => `Encuentra ${place}.`,
  empty: {
    emptyLine: "Encuentra una línea vacía.",
    emptyText: "Solo coincide un texto vacío.",
    emptySpot: "Coincide con un punto vacío en cualquier lugar.",
  },
  must: (condition, bodies) =>
    `${
      {
        contain: "debe contener",
        "not contain": "no debe contener",
        "start with": "debe empezar con",
        "not start with": "no debe empezar con",
      }[condition]
    } ${list(bodies, " y ")}`,
  onlyConditions: (conditions) => `El texto ${conditions.join("; ")}`,
  withConditions: (body, conditions) => [body, ...conditions].join("; "),
  ignoringCase: ", sin distinguir mayúsculas y minúsculas",
  fullStop: ".",
  parts: (count, more) =>
    `${count} ${count === 1 ? "parte" : "partes"}${more ? " más" : ""}, ${count === 1 ? "explicada" : "explicadas"} abajo`,
  choices: (count) => `una de ${count} alternativas`,
  steps: (count) => `un grupo de ${count} partes`,
  opening: (kind, detail) =>
    ({
      ahead: "comprueba que lo que sigue es:",
      "not ahead": "comprueba que lo que sigue no es:",
      behind: "comprueba que lo anterior es:",
      "not behind": "comprueba que lo anterior no es:",
      named: `captura con el nombre ${detail}:`,
      numbered: `captura en el grupo ${detail}:`,
      flags: `grupo con las opciones ${detail}:`,
      group: "grupo:",
      atomic: "grupo que nunca se reintenta:",
      condition: `si el grupo ${detail} coincidió:`,
      ahead_condition: "si lo que sigue es:",
    })[kind] ?? "",
  closing: (kind) =>
    ({
      check: "fin de la comprobación",
      capture: "fin de la captura",
      group: "fin del grupo",
      choice: "fin de la elección",
    })[kind],
  orBranch: "o",
  otherwise: "si no",
  conditional: (group, yes, no) => `si el grupo ${group} coincidió ${yes}, si no ${no}`,
  possessive: ", nunca devuelto",
  again: (group) =>
    group === "0" ? "el patrón completo otra vez" : `el patrón del grupo ${group} otra vez`,
  special: {
    "ignore case on": "desde aquí, ignora mayúsculas y minúsculas",
    "flags on": "desde aquí, se aplican otras opciones",
    comment: "un comentario",
    "last match end": "el punto donde terminó la última coincidencia",
    keep: "el punto donde empieza la coincidencia devuelta",
    "line break": "un salto de línea",
    grapheme: "un carácter visible, como un emoji con sus modificadores",
    "end, before a final line break":
      "el final del texto, o justo antes de un último salto de línea",
    "engine instruction": "una instrucción para el motor de regex",
    "engine setting": "un ajuste del motor",
    "flag i": "ignora mayúsculas y minúsculas",
    "flag -i": "vuelve a distinguir mayúsculas y minúsculas",
    "flag m": "^ y $ funcionan en cada línea",
    "flag s": "el punto también acepta saltos de línea",
    "flag x": "se ignoran los espacios y comentarios # del patrón",
    "flag U": "las repeticiones toman lo menos posible",
    "flag n": "los grupos simples no se capturan",
    "flag a": "\\d, \\w y \\s solo aceptan ASCII",
    "flag other": "otra opción del motor",
  },
  speed: {
    slow: (length, time, long) =>
      time === null
        ? `${long ? "Lenta con textos largos" : "Lenta"}: con un texto de ${length} caracteres, esta regex seguía en marcha tras 1 segundo.`
        : `${long ? "Lenta con textos largos" : "Lenta"}: un texto de ${length} caracteres ocupa esta regex durante ${duration(time)}.`,
    cause: (part) => `La causa es ${part}: el motor prueba los mismos caracteres una y otra vez.`,
    measured: "Medido en JavaScript. El tiempo puede variar en tu motor.",
    fixed: (texts, time) =>
      `Esta versión encuentra lo mismo en ${texts} textos de prueba y lee el texto lento en ${duration(time)}.`,
    partly: "Es más rápida, pero un texto más largo aún puede frenarla.",
    noFix:
      "No hay una corrección probada. Haz que las partes repetidas vecinas no acepten los mismos caracteres, o limita la longitud del texto.",
    safe: (attacks) =>
      attacks
        ? `Ningún texto lento encontrado: ${attacks} ataques probados, hasta 25 000 caracteres. Es una prueba, no una demostración.`
        : "Aquí nada se repite lo suficiente para frenar esta regex.",
    linear: (label) =>
      `${label} lee cualquier texto en un tiempo proporcional a su longitud, así que esta regex no puede bloquearlo.`,
    unknown: "No se pudo medir aquí la velocidad de esta regex.",
  },
  compare: {
    same: (texts) =>
      `Ninguna diferencia encontrada en ${texts} textos de prueba. Es una prueba, no una demostración.`,
    different: (count) =>
      `${count === 1 ? "1 texto muestra" : `${count} textos muestran`} una diferencia.`,
    unknown: "Estas dos regex no se pudieron comparar aquí.",
  },
  notes: {
    wildDot: () =>
      "Este punto acepta cualquier carácter, no solo un punto. Escribe \\. para un punto real.",
    looseChoice: () =>
      "^ solo afecta a la primera opción y $ solo a la última. Agrupa las opciones para comprobar todo el texto.",
    wideRange: (syntax) => `${syntax} también acepta [ \\ ] ^ _ y el acento grave. Escribe A-Za-z.`,
    digitRange: (syntax, range) => `${syntax} acepta un solo dígito, no un número en ${range}.`,
    wordsInClass: (syntax) =>
      `${syntax} acepta un solo carácter, no una de las palabras. Usa (?:…) para palabras.`,
    notSupported: (label, syntax) => `${label} no admite ${syntax}.`,
    lateFlags: (label, syntax) => `${label} solo admite ${syntax} al inicio del patrón.`,
    pythonZ: () => `\\z necesita Python 3.14 o posterior.`,
    python311: () => `Los grupos posesivos y atómicos necesitan Python 3.11 o posterior.`,
    unicodeDigits: (label) =>
      `En ${label}, \\d también acepta dígitos de otras escrituras, como los árabes.`,
    rubyLines: () =>
      `En Ruby, ^ y $ funcionan en cada línea. Usa \\A y \\z para comprobar todo el texto.`,
    dollarNewline: (label, syntax) =>
      `En ${label}, $ también acepta un salto de línea final. Usa ${syntax} para un final estricto.`,
    endNewline: (label) =>
      `En ${label}, \\Z también acepta un salto de línea final. Usa \\z para un final estricto.`,
    lookbehindFixed: (label) => `${label} exige una búsqueda hacia atrás de longitud fija.`,
    lookbehindBounded: (label) => `${label} exige una búsqueda hacia atrás de longitud limitada.`,
    loopCaptures: () =>
      "Cuando un grupo está dentro de una repetición, su valor puede variar en JavaScript.",
    balancing: () => `Es un grupo de equilibrio de .NET. Cuenta aperturas y cierres anidados.`,
    translated: (label) =>
      `Es un patrón de ${label}. Las pruebas se ejecutan en tu motor de JavaScript con un patrón equivalente.`,
    untestable: (label) =>
      `JavaScript no puede ejecutar este patrón de ${label}: aquí se puede leer, pero no probar.`,
  },
};

/** @type {Wording} */
const zh = {
  nouns: {
    digit: { one: "一个数字", many: "数字" },
    "not digit": { one: "一个非数字字符", many: "非数字字符" },
    "hex digit": {
      one: "一个十六进制数字（0–9、a–f、A–F）",
      many: "十六进制数字（0–9、a–f、A–F）",
    },
    "uppercase letter": { one: "一个大写字母（A–Z）", many: "大写字母（A–Z）" },
    "lowercase letter": { one: "一个小写字母（a–z）", many: "小写字母（a–z）" },
    letter: { one: "一个字母（a–z 或 A–Z）", many: "字母（a–z 或 A–Z）" },
    "letter, either case": { one: "一个字母（a–z，不分大小写）", many: "字母（a–z，不分大小写）" },
    "letter or digit": {
      one: "一个字母或数字（a–z、A–Z、0–9）",
      many: "字母或数字（a–z、A–Z、0–9）",
    },
    word: { one: "一个单词字符（a–z、A–Z、0–9 或 _）", many: "单词字符（a–z、A–Z、0–9 或 _）" },
    "unicode word": {
      one: "一个单词字符（任何语言的字母、数字或 _）",
      many: "单词字符（任何语言的字母、数字或 _）",
    },
    "not word": { one: "一个 a–z、A–Z、0–9、_ 以外的字符", many: "a–z、A–Z、0–9、_ 以外的字符" },
    "not unicode word": { one: "一个非单词字符", many: "非单词字符" },
    space: { one: "一个空白字符", many: "空白字符" },
    "not space": { one: "一个非空白字符", many: "非空白字符" },
    "path segment character": {
      one: '一个除 "/"、"\\"、NUL 和换行符以外的字符',
      many: '除 "/"、"\\"、NUL 和换行符以外的字符',
    },
    "empty character class": { one: "永不匹配的空字符类", many: "永不匹配的空字符类" },
  },
  positions: {
    start: "文本开头",
    end: "文本结尾",
    "line start": "行首",
    "line end": "行尾",
    "word start": "单词开头",
    "word end": "单词结尾",
    "word boundary": "单词边界",
    "not word boundary": "非单词边界的位置",
  },
  members: {
    digit: "0–9",
    "not digit": "任何非数字",
    word: "a–z、A–Z、0–9、_",
    "unicode word": "任何语言的单词字符",
    "not word": "任何非单词字符",
    "not unicode word": "任何非单词字符",
    space: "空白",
    "not space": "任何非空白字符",
  },
  names: { " ": "空格", "\t": "制表符", "\n": "换行符", "\r": "回车符" },
  named: (name) => `一个${name}`,
  properties: {
    emoji: { one: "一个表情符号", many: "表情符号" },
    letter: { one: "一个任何语言的字母", many: "任何语言的字母" },
    uppercase: { one: "一个任何语言的大写字母", many: "任何语言的大写字母" },
    lowercase: { one: "一个任何语言的小写字母", many: "任何语言的小写字母" },
    number: { one: "一个任何文字的数字", many: "任何文字的数字" },
    digit: { one: "一个任何文字的十进制数字", many: "任何文字的十进制数字" },
    punctuation: { one: "一个标点符号", many: "标点符号" },
  },
  script: (name) => ({ one: `一个 ${name} 文字的字符`, many: `${name} 文字的字符` }),
  never: "一个永远失败的检查",
  property: (name, negative) => ({
    one: `一个${negative ? "不具有" : "具有"} Unicode 属性 ${name} 的字符`,
    many: `${negative ? "不具有" : "具有"} Unicode 属性 ${name} 的字符`,
  }),
  or: (items) => list(items, " 或 ", "、"),
  and: (items) => list(items, " 和 ", "、"),
  range: (from, to) => `${from} 到 ${to}`,
  digitRange: (from, to) => ({
    one: `一个 ${from} 到 ${to} 的数字`,
    many: `${from} 到 ${to} 的数字`,
  }),
  number: (from, to) => `一个 ${from} 到 ${to} 的数`,
  wholeNumber: "一个没有前导零的整数",
  oneOf: (text, literals) => ({
    one: literals ? text : `一个取自 ${text} 的字符`,
    many: `取自 ${text} 的字符`,
  }),
  noneOf: (text) => ({
    one: `除 ${text} 以外的任何字符`,
    many: `除 ${text} 以外的字符`,
  }),
  set: (operation, members, negative) => {
    if (operation === "intersection" && members.length && !negative) {
      const both = members.join(" 且同时是 ");
      return { one: both, many: `字符（${both}）` };
    }
    const set = members.length
      ? operation === "subtraction"
        ? `${members[0]}（但不包括${list(members.slice(1), " 或 ", "、")}）`
        : `${members.join(" 与 ")} 的${operation === "union" ? "并集" : "交集"}`
      : "空集";
    const text = negative ? `除${set}以外` : set;
    return operation === "subtraction" && members.length && !negative
      ? { one: text, many: `字符（${text}）` }
      : { one: `一个属于${text}的字符`, many: `属于${text}的字符` };
  },
  strings: (text) => ({ one: text, many: `次 ${text}` }),
  symbols: (count) => `${count} 个符号`,
  dot: {
    plain: { one: "任何字符（换行符除外）", many: "字符（不含换行符）" },
    lines: { one: "任何字符，包括换行符", many: "任意字符，包括换行符" },
  },
  anyText: { plain: "一行内的任意文本", lines: "任意文本，可跨行" },
  orNothing: "（可为空）",
  shortest: "，尽可能短",
  lazy: "，尽可能少",
  optional: ({ one }) => `可选的${one}`,
  optionalLiteral: (text, name) => `可选的${name ? zh.named(name) : ` ${text}`}`,
  optionalGroup: (text) => `可选的 ${text}`,
  zeroOrMore: (many) => `零个或多个${many}`,
  oneOrMore: (many) => `一个或多个${many}`,
  zeroOrMoreOf: (text) => `零个或多个 ${text}`,
  oneOrMoreOf: (text) => `一个或多个 ${text}`,
  exactly: (count, many) => `${count} 个${many}`,
  atLeast: (min, many) => `至少 ${min} 个${many}`,
  upTo: (max, many) => `最多 ${max} 个${many}`,
  between: (min, max, many) => `${min} 到 ${max} 个${many}`,
  times: (kind, min, max) =>
    ({
      zeroOrMore: "零次或多次",
      oneOrMore: "一次或多次",
      optional: "可选",
      atLeast: `至少 ${min} 次`,
      upTo: `最多 ${max} 次`,
      between: `${min} 到 ${max} 次`,
      once: "一次",
      exactly: `${min} 次`,
      written: `次数为 ${min}`,
    })[kind] ?? "",
  literalTimes: (text, times) => `${text} ${times}`,
  repeated: (times) => `，重复${/^[\d]/u.test(times) ? " " : ""}${times}`,
  repeatedOptional: "，可选",
  sameAs: (group) => `与第 ${group} 组相同的文本`,
  unmatchedGroup: "（若该组未匹配则为空）",
  wordNote: (unicode) =>
    unicode ? "（单词由任何语言的字母、数字和 _ 组成）" : "（单词由 a–z、A–Z、0–9 和 _ 组成）",
  as: (name) => `（命名为 ${name}）`,
  either: (texts) => (texts.length < 2 ? texts.join("") : `${list(texts, " 或 ", "、")} 之一`),
  ambiguous: /，然后是 |(?<!零个|一个) 或 |之一$/u,
  first: (text) => `一个位置，${text}`,
  next: "，然后是 ",
  separated: (text, count, separator) => `${text}，共 ${count} 次，以 ${separator} 分隔`,
  nextCheck: "，",
  check: (direction, negative, text) =>
    `${direction === "ahead" ? "后面" : "前面"}${negative ? "不是" : "是"} ${text}`,
  at: (text, place) => `位于${place}的 ${text}`,
  fromTo: (text, from, to) => `从${from}到${to}的 ${text}`,
  nothing: "空",
  anyCase: "（不分大小写）",
  exactCase: "（区分大小写）",
  sentence: (lead, body) =>
    ({
      whole: `整个文本必须是：${body}`,
      starts: `文本必须以此开头：${body}`,
      ends: `文本必须以此结尾：${body}`,
      finds: `查找：${body}`,
      line: `查找整行：${body}`,
      lineStart: `在行首查找：${body}`,
      lineEnd: `在行尾查找：${body}`,
    })[lead],
  findsPlace: (place) => `查找${place}。`,
  empty: {
    emptyLine: "查找空行。",
    emptyText: "只匹配空文本。",
    emptySpot: "匹配任意位置的空白处。",
  },
  must: (condition, bodies) =>
    `${
      {
        contain: "必须包含",
        "not contain": "不得包含",
        "start with": "必须以此开头：",
        "not start with": "不得以此开头：",
      }[condition]
    }${list(bodies, " 和 ", "、")}`,
  onlyConditions: (conditions) => `文本${conditions.join("；")}`,
  withConditions: (body, conditions) => [body, ...conditions].join("；"),
  ignoringCase: "，不分大小写",
  fullStop: "。",
  parts: (count, more) => `${more ? "另有 " : ""}${count} 个部分，见下方说明`,
  choices: (count) => `${count} 种选择之一`,
  steps: (count) => `由 ${count} 个部分组成的组`,
  opening: (kind, detail) =>
    ({
      ahead: "检查后面是：",
      "not ahead": "检查后面不是：",
      behind: "检查前面是：",
      "not behind": "检查前面不是：",
      named: `捕获，命名为 ${detail}：`,
      numbered: `捕获为第 ${detail} 组：`,
      flags: `使用标志 ${detail} 的组：`,
      group: "组：",
      atomic: "不再重试的组：",
      condition: `如果第 ${detail} 组已匹配：`,
      ahead_condition: "如果后面是：",
    })[kind] ?? "",
  closing: (kind) =>
    ({ check: "检查结束", capture: "捕获结束", group: "组结束", choice: "选择结束" })[kind],
  orBranch: "或",
  otherwise: "否则",
  conditional: (group, yes, no) => `若第 ${group} 组已匹配则为 ${yes}，否则为 ${no}`,
  possessive: "，不再退回",
  again: (group) => (group === "0" ? "再次使用整个模式" : `再次使用第 ${group} 组的模式`),
  special: {
    "ignore case on": "从这里起不分大小写",
    "flags on": "从这里起使用其他标志",
    comment: "注释",
    "last match end": "上一次匹配结束的位置",
    keep: "返回的匹配从此处开始",
    "line break": "一个换行",
    grapheme: "一个可见字符，例如带修饰符的表情符号",
    "end, before a final line break": "文本结尾，或最后一个换行符之前",
    "engine instruction": "给正则引擎的指令",
    "engine setting": "引擎设置",
    "flag i": "不分大小写",
    "flag -i": "重新区分大小写",
    "flag m": "^ 和 $ 对每一行生效",
    "flag s": "点号也匹配换行符",
    "flag x": "忽略模式中的空格和 # 注释",
    "flag U": "重复尽可能少地匹配",
    "flag n": "普通括号不捕获",
    "flag a": "\\d、\\w 和 \\s 只匹配 ASCII",
    "flag other": "其他引擎选项",
  },
  speed: {
    slow: (length, time, long) =>
      time === null
        ? `${long ? "长文本上很慢" : "很慢"}：在一段 ${length} 个字符的文本上，这个正则运行 1 秒后仍未结束。`
        : `${long ? "长文本上很慢" : "很慢"}：一段 ${length} 个字符的文本让这个正则运行了 ${duration(time)}。`,
    cause: (part) => `原因是 ${part}：引擎会反复尝试相同的字符。`,
    measured: "在 JavaScript 中测得，你的引擎用时可能不同。",
    fixed: (texts, time) =>
      `这个版本在 ${texts} 段测试文本中结果相同，读取慢文本只需 ${duration(time)}。`,
    partly: "它更快了，但更长的文本仍可能让它变慢。",
    noFix: "没有找到经过测试的修复。请让相邻的重复部分不能匹配相同的字符，或限制文本长度。",
    safe: (attacks) =>
      attacks
        ? `没有发现慢文本：尝试了 ${attacks} 种攻击，最长 25,000 个字符。这是测试，不是证明。`
        : "这里没有重复次数多到会拖慢正则的部分。",
    linear: (label) => `${label} 读取文本的时间与长度成正比，这个正则不会让它卡死。`,
    unknown: "这里无法测试这个正则的速度。",
  },
  compare: {
    same: (texts) => `在 ${texts} 段测试文本中没有发现差异。这是测试，不是证明。`,
    different: (count) => `${count} 段文本显示出差异。`,
    unknown: "这里无法比较这两个正则。",
  },
  notes: {
    wildDot: () => "这个点匹配任意字符，而不只是点。要匹配真正的点，请写 \\.。",
    looseChoice: () => "^ 只作用于第一个选项，$ 只作用于最后一个。请把选项分组以检查整个文本。",
    wideRange: (syntax) => `${syntax} 还会匹配 [ \\ ] ^ _ 和反引号。请写 A-Za-z。`,
    digitRange: (syntax, range) => `${syntax} 只匹配一位数字，而不是 ${range} 之间的数。`,
    wordsInClass: (syntax) => `${syntax} 只匹配一个字符，而不是其中一个单词。单词请用 (?:…)。`,
    notSupported: (label, syntax) => `${label} 不支持 ${syntax}。`,
    lateFlags: (label, syntax) => `${label} 只允许 ${syntax} 出现在模式开头。`,
    pythonZ: () => `\\z 需要 Python 3.14 或更高版本。`,
    python311: () => `占有型和原子组需要 Python 3.11 或更高版本。`,
    unicodeDigits: (label) => `在 ${label} 中，\\d 也匹配其他文字的数字，例如阿拉伯数字。`,
    rubyLines: () => `在 Ruby 中，^ 和 $ 对每一行生效。要检查整个文本，请使用 \\A 和 \\z。`,
    dollarNewline: (label, syntax) =>
      `在 ${label} 中，$ 也匹配最后一个换行符之前的位置。要严格匹配结尾，请使用 ${syntax}。`,
    endNewline: (label) =>
      `在 ${label} 中，\\Z 也匹配最后一个换行符之前的位置。要严格匹配结尾，请使用 \\z。`,
    lookbehindFixed: (label) => `${label} 要求后行断言的长度固定。`,
    lookbehindBounded: (label) => `${label} 要求后行断言有最大长度。`,
    loopCaptures: () => "当一个组位于重复之内时，它在 JavaScript 中的值可能不同。",
    balancing: () => `这是 .NET 平衡组，用于统计嵌套的开闭。`,
    translated: (label) => `这是 ${label} 模式。测试在你的 JavaScript 引擎中使用等价模式运行。`,
    untestable: (label) => `JavaScript 无法运行这个 ${label} 模式，因此只能阅读，不能测试。`,
  },
};

/** @type {Readonly<Record<string, Wording>>} */
export const WORDINGS = Object.freeze({ en, "zh-CN": zh, es, fr });

/** @param {string} [language] */
export function wordingFor(language = "en") {
  if (!Object.hasOwn(WORDINGS, language))
    throw new RangeError(`Readings are available in ${Object.keys(WORDINGS).join(", ")}.`);
  return WORDINGS[language];
}
