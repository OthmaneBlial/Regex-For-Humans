export interface SourceLocation {
  line: number;
  column: number;
}

export type Repetition = (
  | { kind: "exact"; min: number }
  | { kind: "range"; min: number; max: number }
  | { kind: "atLeast"; min: number }
  | { kind: "zeroOrMore" }
  | { kind: "oneOrMore" }
) & { lazy?: boolean };

interface SegmentBase {
  /** Effective native flags inside a local group; absent for ordinary global scopes. */
  flags?: string;
  sourceStart: number;
  sourceEnd: number;
  source: string;
  text: string;
  explanation: string;
  line: number;
  column: number;
}

export interface AnchorSegment extends SegmentBase {
  kind: "anchor";
  edge: "start" | "end";
  mode: "input" | "line";
}

export interface BoundarySegment extends SegmentBase {
  kind: "boundary";
  negative: boolean;
}

export interface TextSegment extends SegmentBase {
  kind: "atom";
  atomType: "wildcard" | "shorthand" | "literal";
  repetition: Repetition | null;
}

export interface CharacterSetSegment extends SegmentBase {
  kind: "atom";
  atomType: "charSet";
  repetition: Repetition | null;
  negative: boolean;
}

export interface UnicodePropertySegment extends SegmentBase {
  kind: "atom";
  atomType: "unicodeProperty";
  property: string;
  propertyType: "character" | "string";
  negative: boolean;
  repetition: Repetition | null;
}

export type ClassSetOperation = "union" | "intersection" | "subtraction";

export type CharacterClassMember = (
  | { kind: "literal"; value: string }
  | { kind: "range"; from: string; to: string }
  | { kind: "shorthand"; value: string }
  | { kind: "strings"; values: string[] }
  | { kind: "stringCodePoints"; codePoints: string[] }
  | {
      kind: "set";
      operation: ClassSetOperation;
      negative: boolean;
      members: CharacterClassMember[];
      endLocation: SourceLocation;
    }
  | {
      kind: "unicodeProperty";
      value: string;
      propertyType: "character" | "string";
      negative: boolean;
      propertyLocation: SourceLocation;
    }
) & {
  location: SourceLocation;
  text: string;
  source: string;
  sourceStart: number;
  sourceEnd: number;
};

export interface CharacterClassSegment extends SegmentBase {
  kind: "atom";
  atomType: "characterClass";
  negative: boolean;
  repetition: Repetition | null;
  members: CharacterClassMember[];
  operation?: ClassSetOperation;
  endLocation?: SourceLocation;
}

export interface GroupSegment extends SegmentBase {
  kind: "group";
  edge: "start" | "end";
  capturing: boolean;
  captureIndex: number | null;
  name: string | null;
  repetition: Repetition | null;
  modifiers?: string;
}

export interface BackreferenceSegment extends SegmentBase {
  kind: "backreference";
  reference: string | number;
  captureIndex: number;
  repetition: Repetition | null;
}

export interface AlternationSegment extends SegmentBase {
  kind: "alternation";
  edge: "start" | "branch" | "end";
  alternatives: number;
  repetition: Repetition | null;
}

export interface AssertionSegment extends SegmentBase {
  kind: "assertion";
  edge: "start" | "end";
  direction: "ahead" | "behind";
  negative: boolean;
}

export type RegexSegment =
  | AnchorSegment
  | BoundarySegment
  | TextSegment
  | CharacterSetSegment
  | UnicodePropertySegment
  | CharacterClassSegment
  | GroupSegment
  | AlternationSegment
  | AssertionSegment
  | BackreferenceSegment;

export interface CompileResult {
  source: string;
  flags: string;
  segments: RegexSegment[];
}

export interface CompileOptions {
  flags?: string | undefined;
}

export type ExportTarget =
  | "javascript"
  | "typescript"
  | "python"
  | "rust"
  | "go"
  | "java"
  | "csharp"
  | "php"
  | "ruby";

export interface ExportOptions extends CompileOptions {
  target?: ExportTarget | undefined;
}

export interface RegexExport {
  target: ExportTarget;
  engine: string;
  source: string;
  flags: string;
  originalFlags: string;
  code: string;
  captures: { index: number; name: string | null; targetName: string | null }[];
  requirements: string[];
}

export type AnalysisCode =
  | "NESTED_REPETITION"
  | "ADJACENT_REPETITIONS"
  | "OVERLAPPING_ALTERNATIVES"
  | "UNBOUNDED_WILDCARD"
  | "DOT_ALL_WILDCARD"
  | "LINE_ANCHORS"
  | "LARGE_GENERATED_SOURCE";

export interface AnalysisFinding extends SourceLocation {
  code: AnalysisCode;
  severity: "warning" | "info";
  message: string;
  hint: string;
  sourceStart: number;
  sourceEnd: number;
}

export interface AnalysisResult {
  flags: string;
  warnings: AnalysisFinding[];
  limitations: string[];
}

export interface CompileErrorJSON {
  code: string;
  message: string;
  line: number;
  column: number;
  /** Exclusive one-based UTF-16 column on the same logical source line, when known. */
  endColumn?: number;
  hint?: string;
}

export class CompileError extends Error {
  code: string;
  line: number;
  column: number;
  endColumn?: number;
  hint?: string;

  constructor(
    code: string,
    message: string,
    location: SourceLocation & { endColumn?: number },
    hint?: string,
  );
  toJSON(): CompileErrorJSON;
}

export function compile(source: string, options?: CompileOptions): CompileResult;
/** Generate source code and translate supported regex semantics for a selected engine. */
export function exportRegex(source: string, options?: ExportOptions): RegexExport;
/** Inspect validated rules with structural heuristics, without proving performance safety. */
export function analyze(source: string, options?: CompileOptions): AnalysisResult;
/** Render validated readable rules as a standalone structural SVG. */
export function toSVG(source: string, options?: CompileOptions): string;
/** Edit a group at its opening location, updating references and validating the result. */
export function editGroup(
  source: string,
  location: SourceLocation,
  definition: Pick<GroupSegment, "capturing" | "name">,
  options?: CompileOptions,
): string;
export interface RegexFragment {
  /** Inclusive UTF-16 offset in RegExp.source. */
  start: number;
  /** Exclusive UTF-16 offset in RegExp.source. */
  end: number;
  source: string;
  meaning: string;
  /** How many groups or lookarounds enclose this fragment. */
  depth: number;
  /** Text takes characters, a place checks a position, structure groups the others. */
  kind: "text" | "place" | "structure";
}
/** Some words of the summary, and the parts of the regex they read. */
export interface RegexPhrase {
  /** Offsets in the summary. */
  start: number;
  end: number;
  /** Offsets in the regex. One phrase can read several parts, as in "3 digits, 4 times". */
  parts: [number, number][];
}
export interface RegexExplanation {
  source: string;
  flags: string;
  summary: string;
  phrases: RegexPhrase[];
  fragments: RegexFragment[];
}
export type ReadingLanguage = "en" | "zh-CN" | "es" | "fr";
export interface ExplainOptions {
  /** Language of the summary and fragment meanings. English by default. */
  language?: ReadingLanguage | undefined;
}
export function explain(regex: RegExp, options?: ExplainOptions): RegexExplanation;
/** The engine a pattern was written for. */
export type RegexFlavor =
  | "javascript"
  | "python"
  | "php"
  | "java"
  | "go"
  | "csharp"
  | "ruby"
  | "rust";
export interface SpeedReport {
  /** "ok" and "unknown" are not proofs: only texts that were tried count. */
  status: "slow" | "ok" | "linear" | "unknown";
  /** The slow text, and how it is built: prefix, then repeat × count, then suffix. */
  text?: string;
  build?: { prefix: string; repeat: string; count: number; suffix: string };
  /** Null when the regex was still running after one second. */
  milliseconds?: number | null;
  /** The part of the original pattern that causes it. */
  part?: { start: number; end: number; source: string };
  /** A version that found the same thing in every test text and is fast on the slow one. */
  fix?: {
    source: string;
    /** The pasted line of code with the pattern replaced. */
    input?: string;
    texts: number;
    milliseconds: number;
    /** False when a longer text can still be slow. */
    complete: boolean;
  };
  messages: string[];
}

export interface RegexComparison {
  status: "different" | "same" | "unknown";
  /** How many texts both regexes read. */
  tried: number;
  differences: {
    text: string;
    left: { index: number; value: string } | null;
    right: { index: number; value: string } | null;
  }[];
  messages: string[];
}

export interface ReadOptions extends ExplainOptions {
  /** Read the pattern for this engine instead of detecting it. */
  flavor?: RegexFlavor | undefined;
}
export interface ReadingNote {
  code: string;
  /** An "error" means the chosen engine refuses this syntax. */
  severity: "error" | "warning" | "info";
  message: string;
  /** For a classic mistake: where it is in the regex, and what to write instead when that is certain. */
  start?: number;
  end?: number;
  replacement?: string | null;
}
export interface RegexReading extends RegexExplanation {
  flavor: RegexFlavor;
  /** How the flavor was found: the code around the pattern, its syntax, no sign at all, or the caller. */
  detected: "code" | "syntax" | "default" | "chosen";
  /** Every engine that accepts the pattern, most likely first. */
  candidates: RegexFlavor[];
  form: "literal" | "code" | "string" | "bare";
  /** Where the pattern starts in the input. */
  offset: number;
  notes: ReadingNote[];
  /** An equivalent JavaScript pattern for running tests, or null when JavaScript cannot do the same. */
  javascript: {
    source: string;
    flags: string;
    /** The captures of the original pattern and the JavaScript group that holds each one. */
    captures: { index: number; name: string | null; group: number }[];
  } | null;
}
/** Read a regex from any supported engine, bare or inside a line of code. */
export function read(input: string, options?: ReadOptions): RegexReading;
export interface ReverseTranslation {
  rules: string;
  flags: string;
  /** Present when editable Unicode rules may behave differently from a legacy regex. */
  warning?: string;
}
export function regexToRules(regex: RegExp): ReverseTranslation;
export function regexMatchingThroughLines(lines: string): string;
/** Construct from source/flags only, retaining native syntax errors and checking scoped runtime behavior. */
export function toRegExp(result: CompileResult | Pick<CompileResult, "source" | "flags">): RegExp;
