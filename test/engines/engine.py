"""Run regexes in Python's re module. Lines in: base64 pattern, options, base64 text."""
import base64, re, sys

FLAGS = {"i": re.I, "m": re.M, "s": re.S, "x": re.X, "a": re.A}
b64 = lambda text: base64.b64encode(text.encode()).decode()
for line in sys.stdin.read().splitlines():
    pattern, options, text = line.split("\t")
    try:
        flags = 0
        for letter in options:
            flags |= FLAGS[letter]
        found = re.search(base64.b64decode(pattern).decode(), base64.b64decode(text).decode(), flags)
        groups = [found.group(0), *found.groups()] if found else None
        print("-" if groups is None else ",".join("~" if g is None else b64(g) for g in groups))
    except Exception as error:
        print("!" + b64(str(error)))
