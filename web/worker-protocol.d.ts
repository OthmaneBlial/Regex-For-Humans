export type MatchMode = "full" | "search";

export type ExpectedDetails = {
  spans?: Array<[number, number]>;
  captures?: Array<Array<string | null>>;
  replacement?: { template: string; result: string };
};

export type ExpectationChecks = {
  spans?: boolean;
  captures?: boolean;
  replacement?: boolean;
};

export type TestCase = {
  id: number;
  text: string;
  expected: boolean;
  expect?: ExpectedDetails;
};

export type TestPayload = {
  source: string;
  flags: string;
  mode: MatchMode;
  cases: TestCase[];
  captureCount?: number;
  diagnose?: true | "repeat";
};

export type TestRequest = TestPayload & { id: number };

export type MatchRange = { start: number; end: number };

export type Diagnosis = {
  progress?: MatchRange & { offset: number };
  wordBoundaryAt?: number;
  repeat?: { first: boolean; secondStart: number; second: boolean };
  fix?:
    | { kind: "ignore-case" | "line-anchors" | "trim-end" | "whole-input" | "anchor-choice" }
    | { kind: "class-hyphen" | "literal-dot" | "lazy-dot"; at: number };
};

export type CaptureValue = { value: string | null; range: MatchRange | null };
export type MatchDetail = {
  value: string;
  range: MatchRange;
  captures: CaptureValue[];
};

export type TestResult = {
  id: number;
  actual: boolean;
  pass: boolean;
  detail: string;
  matchRange?: MatchRange | null;
  matches?: MatchDetail[];
  indicesAvailable?: boolean;
  limitReached?: boolean;
  checks?: ExpectationChecks;
  replacement?: string;
  matchesTruncated?: boolean;
  diagnosis?: Diagnosis;
};

export type WorkerReply = { id: number; results: TestResult[] } | { id: number; error: string };
