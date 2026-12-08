import { quoteText } from "./display.js";
import { applyModifiers } from "./flags.js";

/** @typedef {import('./regex-to-rules.js').PositionedAtom} PositionedAtom */
/** @typedef {import('./regex-to-rules.js').AtomToken} AtomToken */
/** @typedef {{one: string, many: string}} Noun */

const SUMMARY_LIMIT = 300;

const CHARACTER_NAMES = new Map([
  [" ", "space"],
  ["\t", "tab"],
  ["\n", "newline"],
  ["\r", "carriage return"],
]);

/** Show text as people write it, without JSON's doubled backslashes and quotes. @param {string} text */
function quoted(text) {
  const visible = quoteText(text)
    .slice(1, -1)
    .replace(/\\(["\\])/gu, "$1");
  return text.includes('"') ? `'${visible}'` : `"${visible}"`;
}

/** @param {string[]} items */
function orList(items) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} or ${items.at(-1)}`;
}

/** @type {Record<string, Noun>} */
const NOUNS = {
  digit: { one: "a digit", many: "digits" },
  "not digit": { one: "a character that isn’t a digit", many: "characters that aren’t digits" },
  "hex digit": { one: "a hex digit (0–9, a–f, A–F)", many: "hex digits (0–9, a–f, A–F)" },
  "uppercase letter": { one: "an uppercase letter (A–Z)", many: "uppercase letters (A–Z)" },
  "lowercase letter": { one: "a lowercase letter (a–z)", many: "lowercase letters (a–z)" },
  letter: { one: "a letter (a–z or A–Z)", many: "letters (a–z or A–Z)" },
  word: {
    one: "a word character (a–z, A–Z, 0–9 or _)",
    many: "word characters (a–z, A–Z, 0–9 or _)",
  },
  "not word": {
    one: "a character other than a–z, A–Z, 0–9 or _",
    many: "characters other than a–z, A–Z, 0–9 or _",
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
};

/** @type {Record<string, string>} */
const POSITIONS = {
  start: "the start of the text",
  end: "the end of the text",
  "line start": "the start of a line",
  "line end": "the end of a line",
  "word boundary": "the edge of a word",
  "not word boundary": "a spot that isn’t the edge of a word",
};

/** @type {Record<string, string>} */
const CLASS_MEMBERS = {
  digit: "0–9",
  "not digit": "any non-digit",
  word: "a–z, A–Z, 0–9, _",
  "not word": "any non-word character",
  space: "whitespace",
  "not space": "any non-whitespace character",
};

/** @type {Record<string, string>} */
const PROPERTIES = {
  L: "letter in any language",
  Letter: "letter in any language",
  Lu: "uppercase letter in any language",
  Ll: "lowercase letter in any language",
  N: "number in any script",
  Nd: "digit in any script",
  P: "punctuation mark",
};

/** @param {string} phrase @returns {Noun|undefined} */
function propertyNoun(phrase) {
  const property = /^(not )?unicode property "(.*)"$/u.exec(phrase);
  if (!property) return undefined;
  const name = Object.hasOwn(PROPERTIES, property[2]) ? PROPERTIES[property[2]] : undefined;
  const verb = property[1] ? "without" : "with";
  if (name && !property[1]) {
    const many = name.replace(
      /^((?:uppercase |lowercase )?letter|number|digit|punctuation mark)/u,
      "$1s",
    );
    return { one: `${/^u/u.test(name) ? "an" : "a"} ${name}`, many };
  }
  return {
    one: `a character ${verb} the Unicode property ${property[2]}`,
    many: `characters ${verb} the Unicode property ${property[2]}`,
  };
}

/** @param {string} member */
function classMember(member) {
  const range = /^range (".*") to (".*")$/u.exec(member);
  if (range) {
    const from = JSON.parse(range[1]);
    const to = JSON.parse(range[2]);
    return /^[A-Za-z0-9]{2}$/u.test(from + to) ? `${from}–${to}` : `${range[1]} to ${range[2]}`;
  }
  if (member.startsWith('"')) {
    const value = JSON.parse(member);
    const name = CHARACTER_NAMES.get(value);
    return name ? `a ${name}` : quoted(value);
  }
  if (Object.hasOwn(CLASS_MEMBERS, member)) return CLASS_MEMBERS[member];
  return propertyNoun(member)?.one ?? member;
}

/** @param {AtomToken} atom */
function isEverything(atom) {
  if (atom.allCharacters) return true;
  const { members, negative } = atom.classMembers ?? { members: [], negative: true };
  return (
    !negative &&
    ["digit", "word", "space"].some(
      (kind) => members.includes(kind) && members.includes(`not ${kind}`),
    )
  );
}

/** @param {AtomToken} atom @param {string} flags @returns {Noun} */
function noun(atom, flags) {
  if (isEverything(atom))
    return {
      one: "any character, even a line break",
      many: "characters of any kind, even line breaks",
    };
  if (atom.nativeDot)
    return flags.includes("s")
      ? {
          one: "any character, even a line break",
          many: "characters of any kind, even line breaks",
        }
      : { one: "any character except a line break", many: "characters (no line breaks)" };
  if (atom.classSet) {
    const { operation, negative, members } = atom.classSet;
    const set = members.length
      ? `the ${operation} of ${members.map((member) => noun(member, flags).one).join(" and ")}`
      : "the empty set";
    const text = negative ? `the complement of ${set}` : set;
    return { one: `a member of ${text}`, many: `members of ${text}` };
  }
  if (atom.strings) {
    const text = orList(atom.strings.map(({ value }) => quoted(value)));
    return { one: text, many: `of ${text}` };
  }
  if (atom.set || atom.classMembers) {
    const negative = (atom.set ?? atom.classMembers)?.negative;
    const raw = atom.set ? atom.set.values.map(quoteText) : (atom.classMembers?.members ?? []);
    const range = !negative && raw.length === 1 && /^range "(\d)" to "(\d)"$/u.exec(raw[0]);
    if (range)
      return {
        one: `a digit from ${range[1]} to ${range[2]}`,
        many: `digits from ${range[1]} to ${range[2]}`,
      };
    const members = raw.map(classMember);
    const list = orList(members);
    if (negative)
      return { one: `any character except ${list}`, many: `characters other than ${list}` };
    const literals = raw.every((member) => member.startsWith('"'));
    return { one: literals ? list : `one character from ${list}`, many: `characters from ${list}` };
  }
  const phrase = atom.phrase ?? atom.category ?? "";
  const known = propertyNoun(phrase);
  if (known) return known;
  const letters = ["uppercase letter", "lowercase letter", "letter"];
  if (flags.includes("i") && letters.includes(phrase))
    return { one: "a letter (a–z, either case)", many: "letters (a–z, either case)" };
  return Object.hasOwn(NOUNS, phrase) ? NOUNS[phrase] : { one: phrase, many: phrase };
}

/** @param {PositionedAtom} atom @param {string} source */
function times(atom, source) {
  switch (atom.kind) {
    case "zeroOrMore":
      return "zero or more times";
    case "oneOrMore":
      return "one or more times";
    case "optional":
      return "optional";
  }
  if (!Number.isSafeInteger(atom.min) || (atom.kind === "range" && !Number.isSafeInteger(atom.max)))
    return `with the count ${quoted(source)}`;
  if (atom.kind === "atLeast") return `${atom.min} or more times`;
  if (atom.kind === "range" && atom.min !== atom.max)
    return atom.min === 0 ? `up to ${atom.max} times` : `${atom.min} to ${atom.max} times`;
  return atom.min === 1 ? "once" : `${atom.min} times`;
}

/** @param {PositionedAtom} atom @param {string} source */
function groupRepeat(atom, source) {
  if (atom.kind === null) return "";
  const count = times(atom, source);
  const lazy = atom.lazy ? ", as few as possible" : "";
  return atom.kind === "optional" ? `, optional${lazy}` : `, repeated ${count}${lazy}`;
}

/** A quantified non-group atom. @param {PositionedAtom} atom @param {string} flags @param {string} source */
function leafMeaning(atom, flags, source) {
  const phrase = atom.phrase ?? "";
  const lazy = atom.lazy && atom.kind !== "exact" ? ", as few as possible" : "";
  const position = Object.hasOwn(POSITIONS, phrase);
  const reference = /^same as capture (.*)$/u.exec(phrase);
  if (atom.literal !== undefined || position || reference) {
    const base = reference
      ? `the same text as group ${reference[1]}`
      : position
        ? POSITIONS[phrase]
        : quoted(atom.literal ?? "");
    const name = CHARACTER_NAMES.get(atom.literal ?? "");
    if (atom.kind === null) return name ? `a ${name}` : base;
    if (atom.kind === "optional") return `an optional ${name ?? base.replace(/^the /u, "")}${lazy}`;
    if (atom.kind === "oneOrMore" || atom.kind === "zeroOrMore")
      return `${atom.kind === "oneOrMore" ? "one" : "zero"} or more of ${base}${lazy}`;
    return `${base} ${times(atom, source)}${lazy}`;
  }
  const { one, many } = noun(atom, flags);
  if (atom.kind === null) return one;
  if (atom.kind === "optional")
    return `${/^(?:an? |")/u.test(one) ? `an optional ${one.replace(/^an? /u, "")}` : `optionally ${one}`}${lazy}`;
  if (atom.kind === "zeroOrMore" || atom.kind === "oneOrMore") {
    const orNothing = atom.kind === "zeroOrMore" ? " (or nothing)" : "";
    const short = atom.lazy ? ", as short as possible" : "";
    if (isEverything(atom) || (atom.nativeDot && flags.includes("s")))
      return `any text, even across lines${orNothing}${short}`;
    if (atom.nativeDot) return `any text on one line${orNothing}${short}`;
    return `${atom.kind === "zeroOrMore" ? "zero" : "one"} or more ${many}${lazy}`;
  }
  const { min, max } = atom;
  if (!Number.isSafeInteger(min) || (atom.kind === "range" && !Number.isSafeInteger(max)))
    return `${many} ${times(atom, source)}`;
  if (atom.kind === "atLeast") return `${min} or more ${many}${lazy}`;
  if (atom.kind === "range" && min !== max)
    return min === 0 ? `up to ${max} ${many}${lazy}` : `${min} to ${max} ${many}${lazy}`;
  return min === 1 ? one : `${min} ${many}`;
}

/** @param {PositionedAtom[]} sequence */
export function combineLiterals(sequence) {
  /** @type {PositionedAtom[]} */
  const parts = [];
  for (const atom of sequence) {
    const previous = parts.at(-1);
    if (
      previous?.literal !== undefined &&
      atom.literal !== undefined &&
      previous.kind === null &&
      atom.kind === null
    ) {
      previous.literal += atom.literal;
      previous.end = atom.end;
    } else {
      parts.push({ ...atom });
    }
  }
  return parts;
}

/** The meaning of one fragment that contains no others. @param {PositionedAtom} atom @param {string} flags @param {string} source */
export function fragmentMeaning(atom, flags, source) {
  const meaning = leafMeaning(atom, flags, source.slice(atom.index, atom.end));
  if (atom.phrase?.endsWith("word boundary"))
    return `${meaning} (words are made of a–z, A–Z, 0–9 and _)`;
  if (atom.phrase?.startsWith("same as capture "))
    return `${meaning} (nothing, if it didn’t match)`;
  return meaning;
}

/** @param {PositionedAtom} atom @param {number} [number] */
export function groupOpening(atom, number) {
  if (atom.assertion) {
    const where = atom.assertion.direction === "ahead" ? "what comes next" : "what comes before";
    return `check that ${where} ${atom.assertion.negative ? "is not" : "is"}:`;
  }
  if (atom.group?.capturing)
    return atom.group.name
      ? `capture as ${quoted(atom.group.name)}:`
      : `capture as group ${number}:`;
  if (atom.group?.modifiers) return `group with the flags ${quoted(atom.group.modifiers)}:`;
  return "group:";
}

/** @param {PositionedAtom} atom @param {string} source */
export function groupClosing(atom, source) {
  const inner = atom.group ?? atom.assertion;
  const repeat = groupRepeat(atom, source.slice((inner?.close ?? 0) + 1, atom.end));
  return `end of ${atom.assertion ? "check" : atom.group?.capturing ? "capture" : "group"}${repeat}`;
}

/** @param {PositionedAtom} atom */
const isOneLine = (atom) => atom.nativeDot && atom.kind === "zeroOrMore";

/** @param {PositionedAtom[]} atoms @param {string} flags @param {string} source @returns {string} */
function inline(atoms, flags, source) {
  return join(parts(atoms, flags, source)) || "nothing";
}

/** @param {PositionedAtom} atom @param {string} flags @param {string} source @returns {string} */
function phrase(atom, flags, source) {
  if (atom.alternation)
    return choice(
      atom.alternation.branches.map(({ atoms }) => atoms),
      flags,
      source,
    );
  if (atom.assertion) {
    const { direction, negative, atoms } = atom.assertion;
    return `${negative ? "not " : ""}${direction === "ahead" ? "followed" : "preceded"} by ${wrap(parts(atoms, flags, source))}${groupRepeat(atom, source.slice(atom.assertion.close + 1, atom.end))}`;
  }
  if (atom.group) {
    const inner = atom.group.modifiers ? applyModifiers(flags, atom.group.modifiers) : flags;
    const contents = parts(atom.group.atoms, inner, source);
    const name = atom.group.name ? ` as ${quoted(atom.group.name)}` : "";
    const repeated = atom.kind !== null && atom.group.atoms.some(({ kind }) => kind !== null);
    const text = wrap(contents).replace(/^(?!\().*$/su, repeated ? "($&)" : "$&");
    if (atom.kind === "optional" && !atom.lazy) return `optionally ${text}${name}`;
    return `${text}${name}${groupRepeat(atom, source.slice(atom.group.close + 1, atom.end))}`;
  }
  return leafMeaning(atom, flags, source.slice(atom.index, atom.end));
}

/** Lookarounds describe the position just reached, so they follow a comma instead of "then". @param {string[]} items */
function join(items) {
  const check = /^(?:not )?(?:followed|preceded) by /u;
  return items
    .map((item, index) => {
      if (index === 0) return check.test(item) ? `a spot ${item}` : item;
      return `${check.test(item) ? ", " : ", then "}${item}`;
    })
    .join("");
}

/** @param {string[]} items */
function wrap(items) {
  const text = join(items) || "nothing";
  return items.length > 1 || text.startsWith("either ") ? `(${text})` : text;
}

/** @param {PositionedAtom[]} atoms @param {string} flags @param {string} source @returns {string[]} */
function parts(atoms, flags, source) {
  return combineLiterals(atoms).flatMap((atom) => {
    // A plain group adds nothing to the sentence, so its contents join the sequence.
    const { group } = atom;
    if (
      group &&
      !group.name &&
      !group.modifiers &&
      atom.kind === null &&
      !group.atoms[0]?.alternation
    )
      return parts(group.atoms, flags, source);
    if (
      group?.atoms[0]?.alternation &&
      !group.name &&
      !group.modifiers &&
      atom.kind === null &&
      atoms.length === 1
    )
      return parts(group.atoms, flags, source);
    return [phrase(atom, flags, source)];
  });
}

/** @param {PositionedAtom[][]} branches @param {string} flags @param {string} source */
function choice(branches, flags, source) {
  const texts = branches.map((atoms) => {
    const first = /^(?:line )?start$/u.test(atoms[0]?.phrase ?? "")
      ? POSITIONS[atoms[0].phrase ?? ""]
      : "";
    const last = /^(?:line )?end$/u.test(atoms.at(-1)?.phrase ?? "")
      ? POSITIONS[atoms.at(-1)?.phrase ?? ""]
      : "";
    const text = join(parts(atoms.slice(first ? 1 : 0, last ? -1 : undefined), flags, source));
    const body =
      /, then |(?<!one| zero| \d) or |^either /u.test(text) && !text.startsWith("(")
        ? `(${text})`
        : text;
    if (first && last) return `${body || "nothing"} from ${first} to ${last}`;
    const place = first || last;
    if (!body) return place || "nothing";
    return place ? `${body} at ${place}` : body;
  });
  return `either ${orList(texts)}`;
}

/** Conditions such as (?=.*\d) at the start of a pattern. @param {PositionedAtom} atom @param {string} flags @param {string} source */
function condition(atom, flags, source) {
  if (atom.assertion?.direction !== "ahead" || atom.kind !== null) return undefined;
  const { atoms, negative } = atom.assertion;
  const must = negative ? "must not" : "must";
  const anywhere = atoms.length > 1 && isOneLine(atoms[0]) && !atoms[0].lazy;
  const ends = atoms.at(-1)?.phrase === "end";
  // Anchors inside the check change what "contain" and "start with" mean.
  if (ends) return undefined;
  const body = inline(anywhere ? atoms.slice(1) : atoms, flags, source);
  return { must: `${must} ${anywhere ? "contain" : "start with"}`, body };
}

/** One sentence for the whole pattern. @param {PositionedAtom[]} pattern @param {string} flags @param {string} source */
export function summarize(pattern, flags, source) {
  let atoms = pattern;
  const first = atoms[0]?.phrase ?? "";
  const last = atoms.length > 1 ? (atoms.at(-1)?.phrase ?? "") : "";
  const starts = first === "start" || first === "line start";
  const ends = last === "end" || last === "line end" || (atoms.length === 1 && first === "end");
  atoms = atoms.slice(starts ? 1 : 0, ends ? -1 : undefined);
  const lines = first === "line start" || last === "line end";
  /** @type {Map<string, string[]>} */
  const conditions = new Map();
  while (starts && !lines && atoms.length > (ends ? 1 : 0)) {
    const rule = condition(atoms[0], flags, source);
    if (!rule) break;
    conditions.set(rule.must, [...(conditions.get(rule.must) ?? []), rule.body]);
    atoms = atoms.slice(1);
  }
  let items = parts(atoms, flags, source);
  let length = 0;
  const fits = items.findIndex((item) => {
    length += item.length + 7;
    return length > SUMMARY_LIMIT;
  });
  if (fits === 0)
    items = [`${items.length} ${items.length === 1 ? "part" : "parts"}, explained below`];
  else if (fits > 0)
    items = [
      ...items.slice(0, fits),
      `${items.length - fits} more ${items.length - fits === 1 ? "part" : "parts"}, explained below`,
    ];
  const body = join(items);
  const ignoring = flags.includes("i") ? ", ignoring case" : "";
  const extras = [...conditions]
    .map(
      ([must, bodies]) =>
        `; it ${must} ${bodies.length > 1 ? `${bodies.slice(0, -1).join(", ")} and ${bodies.at(-1)}` : bodies[0]}`,
    )
    .join("");
  if (!body && !extras) {
    if (starts && ends) return lines ? "Finds an empty line." : "Only empty text matches.";
    if (starts || ends) return `Finds ${POSITIONS[starts ? first : last || first]}.`;
    return "Matches an empty spot anywhere.";
  }
  const lead = lines
    ? starts && ends
      ? "Finds a whole line of: "
      : starts
        ? `Finds, at ${POSITIONS[first]}: `
        : `Finds, at ${POSITIONS[last]}: `
    : starts && ends
      ? "The whole text must be "
      : starts
        ? "The text must start with "
        : ends
          ? "The text must end with "
          : "Finds ";
  if (!body) return `The text${extras.replace("; it", "")}${ignoring}.`;
  return `${lead}${body}${extras}${ignoring}.`;
}
