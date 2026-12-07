export const replacementPresets = [
  {
    label: "Swap first and last names",
    rules:
      'line start\ncapture "first" {\n  letters\n}\n" "\ncapture "last" {\n  letters\n}\nline end',
    template: "{last}, {first}",
    input: "Ada Lovelace\nGrace Hopper",
    output: "Lovelace, Ada\nHopper, Grace",
  },
  {
    label: "Wrap each line in quotes",
    rules: 'line start\ncapture "line" {\n  one or more any character\n}\nline end',
    template: '"{line}"',
    input: "orange\nfig",
    output: '"orange"\n"fig"',
  },
  {
    label: "Add a prefix to each line",
    rules: "line start",
    template: "[INFO] ",
    input: "Started\nFinished",
    output: "[INFO] Started\n[INFO] Finished",
  },
  {
    label: "Put the year first in a date",
    rules:
      'line start\ncapture "day" {\n  2 digits\n}\n"/"\ncapture "month" {\n  2 digits\n}\n"/"\ncapture "year" {\n  4 digits\n}\nline end',
    template: "{year}-{month}-{day}",
    input: "07/12/2026\n08/12/2026",
    output: "2026-12-07\n2026-12-08",
  },
  {
    label: "Remove blank lines",
    rules: 'line start\nzero or more one of: " ", "\\t"\noptional "\\r"\n"\\n"',
    template: "",
    input: "Alpha\n  \n\t\nBeta",
    output: "Alpha\nBeta",
  },
];
