"""Run regexes in PCRE2, the engine behind PHP's preg functions, through ctypes."""
import base64, ctypes, ctypes.util, sys

lib = None
for name in [ctypes.util.find_library("pcre2-8"), "/opt/homebrew/lib/libpcre2-8.dylib", "/usr/local/lib/libpcre2-8.dylib"]:
    try:
        lib = ctypes.CDLL(name) if name else None
    except OSError:
        lib = None
    if lib:
        break
if not lib:
    sys.exit("PCRE2 is not installed.")
size, pointer = ctypes.c_size_t, ctypes.c_void_p
lib.pcre2_compile_8.restype = pointer
lib.pcre2_compile_8.argtypes = [ctypes.c_char_p, size, ctypes.c_uint32, ctypes.POINTER(ctypes.c_int), ctypes.POINTER(size), pointer]
lib.pcre2_match_data_create_from_pattern_8.restype = pointer
lib.pcre2_match_data_create_from_pattern_8.argtypes = [pointer, pointer]
lib.pcre2_match_8.argtypes = [pointer, ctypes.c_char_p, size, size, ctypes.c_uint32, pointer, pointer]
lib.pcre2_get_ovector_pointer_8.restype = ctypes.POINTER(size)
lib.pcre2_get_ovector_pointer_8.argtypes = [pointer]
lib.pcre2_get_ovector_count_8.argtypes = [pointer]
FLAGS = {"i": 0x8, "m": 0x400, "s": 0x20, "x": 0x80, "U": 0x40000, "D": 0x10, "A": 0x80000000, "n": 0x2000, "u": 0x80000 | 0x20000}
UTF, UNSET = 0x80000, 2**64 - 1
b64 = lambda data: base64.b64encode(data).decode()
for line in sys.stdin.read().splitlines():
    pattern, options, text = line.split("\t")
    pattern, text = base64.b64decode(pattern), base64.b64decode(text)
    flags = UTF
    for letter in options:
        flags |= FLAGS[letter]
    code, at = ctypes.c_int(), size()
    compiled = lib.pcre2_compile_8(pattern, len(pattern), flags, code, at, None)
    if not compiled:
        print("!" + b64(b"PCRE2 error %d at %d" % (code.value, at.value)))
        continue
    data = lib.pcre2_match_data_create_from_pattern_8(compiled, None)
    result = lib.pcre2_match_8(compiled, text, len(text), 0, 0, data, None)
    if result < 0:
        print("-" if result == -1 else "!" + b64(b"PCRE2 match error %d" % result))
        continue
    spans = lib.pcre2_get_ovector_pointer_8(data)
    count = lib.pcre2_get_ovector_count_8(data)
    pairs = [(spans[2 * i], spans[2 * i + 1]) for i in range(count)]
    print(",".join("~" if start == UNSET else b64(text[start:end]) for start, end in pairs))
