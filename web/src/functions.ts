// Every c-stdlib function as a playground card: its inputs, how to call the C
// version through WebAssembly, and a JavaScript reference that follows the C
// standard library (or the brief's description where libc has no match).
import type { Heap } from "./wasm";

export type Kind = "str" | "int" | "char" | "size";
export interface Arg { name: string; kind: Kind; value: string; }
export interface Bytes { label: string; c: Uint8Array; ref: Uint8Array; }
export interface Result { c: string; ref: string; bytes?: Bytes[]; words?: string[]; list?: string[]; out?: string; }
export interface Fn {
  name: string; group: string; proto: string; doc: string; args: Arg[];
  run(h: Heap, a: Record<string, string>): Result;
}

const enc = (s: string) => new TextEncoder().encode(s);
const q = (s: string | null) => (s === null ? "NULL" : JSON.stringify(s));
const int = (s: string) => (Number.parseInt(s, 10) || 0) | 0;
const ch = (s: string) => (/^-?\d+$/.test(s) ? int(s) : s ? enc(s)[0] : 0);
const ptr = (base: number, p: number, name = "s") => (p ? (p === base ? name : `${name} + ${p - base}`) : "NULL");
const sign = (n: number) => (n > 0 ? "> 0" : n < 0 ? "< 0" : "0");

/** Run a byte-buffer function on C memory and on a JS copy, return both. */
function bytesCase(h: Heap, size: number, init: string, c: (p: number) => number, ref: (b: Uint8Array) => number | null, label = "dest") {
  const p = h.buf(size); h.bytes.set(enc(init).slice(0, size), p);
  const b = new Uint8Array(size).fill(0x2e); b.set(enc(init).slice(0, size));
  const r = c(p), rr = ref(b);
  return { r, rr, p, bytes: { label, c: h.slice(p, size), ref: b } };
}

const pred = (name: string, test: (c: number) => boolean, doc: string): Fn => ({
  name, group: "Characters", proto: `int ${name}(int c)`, doc,
  args: [{ name: "c", kind: "char", value: "A" }],
  run(h, a) { const c = ch(a.c); return { c: h.lib[name as `ft_${string}`](c) ? "true (non-zero)" : "false (0)", ref: test(c) ? "true (non-zero)" : "false (0)" }; },
});
const conv = (name: string, f: (c: number) => number, doc: string): Fn => ({
  name, group: "Characters", proto: `int ${name}(int c)`, doc,
  args: [{ name: "c", kind: "char", value: "g" }],
  run(h, a) { const c = ch(a.c); const show = (n: number) => `${n}${n >= 32 && n < 127 ? ` '${String.fromCharCode(n)}'` : ""}`; return { c: show(h.lib[name as `ft_${string}`](c)), ref: show(f(c)) }; },
});
const isAlpha = (c: number) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const isDigit = (c: number) => c >= 48 && c <= 57;

function cstrIndex(s: Uint8Array, c: number, last: boolean): number {
  c &= 0xff;
  if (c === 0) return s.length;
  const i = last ? s.lastIndexOf(c) : s.indexOf(c);
  return i;
}

export const FUNCTIONS: Fn[] = [
  // Memory
  {
    name: "ft_memset", group: "Memory", proto: "void *ft_memset(void *b, int c, size_t len)",
    doc: "Fills the first len bytes of b with the byte c and returns b.",
    args: [{ name: "b (initial)", kind: "str", value: "hello world" }, { name: "c", kind: "char", value: "*" }, { name: "len", kind: "size", value: "5" }],
    run(h, a) {
      const n = int(a.len), c = ch(a.c);
      const { r, p, bytes } = bytesCase(h, 12, a["b (initial)"], (p) => h.lib.ft_memset(p, c, n), (b) => (b.fill(c & 0xff, 0, n), 0), "b");
      return { c: ptr(p, r, "b"), ref: "b", bytes: [bytes] };
    },
  },
  {
    name: "ft_bzero", group: "Memory", proto: "void ft_bzero(void *s, size_t n)",
    doc: "Writes n zero bytes to s.",
    args: [{ name: "s (initial)", kind: "str", value: "hello world" }, { name: "n", kind: "size", value: "3" }],
    run(h, a) {
      const n = int(a.n);
      const { bytes } = bytesCase(h, 12, a["s (initial)"], (p) => (h.lib.ft_bzero(p, n), 0), (b) => (b.fill(0, 0, n), 0), "s");
      return { c: "(void)", ref: "(void)", bytes: [bytes] };
    },
  },
  {
    name: "ft_memcpy", group: "Memory", proto: "void *ft_memcpy(void *dst, const void *src, size_t n)",
    doc: "Copies n bytes from src to dst. The areas must not overlap: use ft_memmove when they might.",
    args: [{ name: "src", kind: "str", value: "hello" }, { name: "n", kind: "size", value: "5" }],
    run(h, a) {
      const n = int(a.n), src = h.str(a.src, 16);
      const { r, p, bytes } = bytesCase(h, 12, "", (p) => h.lib.ft_memcpy(p, src, n), (b) => (b.set(enc(a.src + "\0").slice(0, n)), 0), "dst");
      return { c: ptr(p, r, "dst"), ref: "dst", bytes: [bytes] };
    },
  },
  {
    name: "ft_memccpy", group: "Memory", proto: "void *ft_memccpy(void *dst, const void *src, int c, size_t n)",
    doc: "Copies bytes from src to dst until it has copied the byte c or n bytes. Returns a pointer just past c in dst, or NULL if c was not found.",
    args: [{ name: "src", kind: "str", value: "key=value" }, { name: "c", kind: "char", value: "=" }, { name: "n", kind: "size", value: "9" }],
    run(h, a) {
      const n = int(a.n), c = ch(a.c) & 0xff, src = h.str(a.src, 16);
      const s = enc(a.src + "\0");
      let stop = -1;
      const { r, p, bytes } = bytesCase(h, 12, "", (p) => h.lib.ft_memccpy(p, src, c, n), (b) => {
        for (let i = 0; i < n; i++) { b[i] = s[i] ?? 0; if (s[i] === c) { stop = i + 1; break; } }
        return 0;
      }, "dst");
      return { c: ptr(p, r, "dst"), ref: stop < 0 ? "NULL" : ptr(1, 1 + stop, "dst"), bytes: [bytes] };
    },
  },
  {
    name: "ft_memmove", group: "Memory", proto: "void *ft_memmove(void *dst, const void *src, size_t len)",
    doc: "Copies len bytes from src to dst, correctly even when the two areas overlap. Here src and dst are the same buffer at two offsets.",
    args: [{ name: "buffer", kind: "str", value: "0123456789" }, { name: "dst offset", kind: "int", value: "2" }, { name: "src offset", kind: "int", value: "0" }, { name: "len", kind: "size", value: "5" }],
    run(h, a) {
      const d = int(a["dst offset"]), s = int(a["src offset"]), n = int(a.len);
      const { bytes } = bytesCase(h, 12, a.buffer, (p) => h.lib.ft_memmove(p + d, p + s, n), (b) => (b.copyWithin(d, s, s + n), 0), "buffer");
      return { c: `buffer + ${d}`, ref: `buffer + ${d}`, bytes: [bytes] };
    },
  },
  {
    name: "ft_memchr", group: "Memory", proto: "void *ft_memchr(const void *s, int c, size_t n)",
    doc: "Finds the first byte c in the first n bytes of s.",
    args: [{ name: "s", kind: "str", value: "find the x here" }, { name: "c", kind: "char", value: "x" }, { name: "n", kind: "size", value: "15" }],
    run(h, a) {
      const s = h.str(a.s), b = enc(a.s + "\0"), c = ch(a.c) & 0xff, n = int(a.n);
      const i = b.subarray(0, n).indexOf(c);
      return { c: ptr(s, h.lib.ft_memchr(s, c, n)), ref: i < 0 ? "NULL" : ptr(0, i || 0, "s").replace(/^NULL$/, "s") };
    },
  },
  {
    name: "ft_memcmp", group: "Memory", proto: "int ft_memcmp(const void *s1, const void *s2, size_t n)",
    doc: "Compares n bytes as unsigned char. Returns a negative, zero or positive number.",
    args: [{ name: "s1", kind: "str", value: "abcdef" }, { name: "s2", kind: "str", value: "abcxyz" }, { name: "n", kind: "size", value: "6" }],
    run(h, a) {
      const n = int(a.n), x = enc(a.s1 + "\0"), y = enc(a.s2 + "\0");
      let r = 0;
      for (let i = 0; i < n && !r; i++) r = (x[i] ?? 0) - (y[i] ?? 0);
      return { c: sign(h.lib.ft_memcmp(h.str(a.s1, n), h.str(a.s2, n), n)), ref: sign(r) };
    },
  },
  {
    name: "ft_calloc", group: "Memory", proto: "void *ft_calloc(size_t count, size_t size)",
    doc: "Allocates count × size bytes, all zero.",
    args: [{ name: "count", kind: "size", value: "4" }, { name: "size", kind: "size", value: "3" }],
    run(h, a) {
      const n = int(a.count) * int(a.size), p = h.adopt(h.lib.ft_calloc(int(a.count), int(a.size)));
      return { c: p ? `${n} bytes, all zero: ${h.slice(p, n).every((x) => x === 0)}` : "NULL", ref: `${n} bytes, all zero: true`, bytes: p ? [{ label: "result", c: h.slice(p, n), ref: new Uint8Array(n) }] : undefined };
    },
  },
  // Strings
  {
    name: "ft_strlen", group: "Strings", proto: "size_t ft_strlen(const char *s)",
    doc: "Counts the bytes before the terminating NUL.",
    args: [{ name: "s", kind: "str", value: "hello, wörld" }],
    run(h, a) { return { c: String(h.lib.ft_strlen(h.str(a.s))), ref: String(enc(a.s).length) }; },
  },
  {
    name: "ft_strlcpy", group: "Strings", proto: "size_t ft_strlcpy(char *dst, const char *src, size_t dstsize)",
    doc: "Copies at most dstsize - 1 bytes and always NUL-terminates (if dstsize > 0). Returns strlen(src), so a result ≥ dstsize means it was cut.",
    args: [{ name: "src", kind: "str", value: "truncate me" }, { name: "dstsize", kind: "size", value: "6" }],
    run(h, a) {
      const n = int(a.dstsize), s = enc(a.src), src = h.str(a.src);
      const { r, bytes } = bytesCase(h, 12, "", (p) => h.lib.ft_strlcpy(p, src, n), (b) => { if (n) { const k = Math.min(s.length, n - 1); b.set(s.subarray(0, k)); b[k] = 0; } return s.length; }, "dst");
      return { c: String(r), ref: String(s.length), bytes: [bytes] };
    },
  },
  {
    name: "ft_strlcat", group: "Strings", proto: "size_t ft_strlcat(char *dst, const char *src, size_t dstsize)",
    doc: "Appends src to dst, writing at most dstsize - strlen(dst) - 1 bytes. Returns the length it tried to create.",
    args: [{ name: "dst (initial)", kind: "str", value: "foo" }, { name: "src", kind: "str", value: "barbaz" }, { name: "dstsize", kind: "size", value: "8" }],
    run(h, a) {
      const n = int(a.dstsize), s = enc(a.src), d = enc(a["dst (initial)"]), src = h.str(a.src);
      const { r, bytes } = bytesCase(h, 12, a["dst (initial)"] + "\0", (p) => h.lib.ft_strlcat(p, src, n), (b) => {
        if (n <= d.length) return n + s.length;
        const k = Math.min(s.length, n - d.length - 1);
        b.set(s.subarray(0, k), d.length); b[d.length + k] = 0;
        return d.length + s.length;
      }, "dst");
      const expect = n <= d.length ? n + s.length : d.length + s.length;
      return { c: String(r), ref: String(expect), bytes: [bytes] };
    },
  },
  {
    name: "ft_strchr", group: "Strings", proto: "char *ft_strchr(const char *s, int c)",
    doc: "Finds the first c in s. c may be '\\0', which finds the terminator.",
    args: [{ name: "s", kind: "str", value: "path/to/file.c" }, { name: "c", kind: "char", value: "/" }],
    run(h, a) { const s = h.str(a.s), i = cstrIndex(enc(a.s), ch(a.c), false); return { c: ptr(s, h.lib.ft_strchr(s, ch(a.c))), ref: i < 0 ? "NULL" : ptr(1, 1 + i) }; },
  },
  {
    name: "ft_strrchr", group: "Strings", proto: "char *ft_strrchr(const char *s, int c)",
    doc: "Finds the last c in s.",
    args: [{ name: "s", kind: "str", value: "path/to/file.c" }, { name: "c", kind: "char", value: "/" }],
    run(h, a) { const s = h.str(a.s), i = cstrIndex(enc(a.s), ch(a.c), true); return { c: ptr(s, h.lib.ft_strrchr(s, ch(a.c))), ref: i < 0 ? "NULL" : ptr(1, 1 + i) }; },
  },
  {
    name: "ft_strnstr", group: "Strings", proto: "char *ft_strnstr(const char *haystack, const char *needle, size_t len)",
    doc: "Finds needle in the first len bytes of haystack (BSD). An empty needle returns haystack.",
    args: [{ name: "haystack", kind: "str", value: "foo bar baz" }, { name: "needle", kind: "str", value: "bar" }, { name: "len", kind: "size", value: "11" }],
    run(h, a) {
      const hs = h.str(a.haystack), n = int(a.len), H = enc(a.haystack), N = enc(a.needle);
      let i = -1;
      if (!N.length) i = 0;
      else for (let k = 0; k < H.length && k + N.length <= n; k++) if (N.every((b, j) => H[k + j] === b)) { i = k; break; }
      return { c: ptr(hs, h.lib.ft_strnstr(hs, h.str(a.needle), n), "haystack"), ref: i < 0 ? "NULL" : ptr(1, 1 + i, "haystack") };
    },
  },
  {
    name: "ft_strncmp", group: "Strings", proto: "int ft_strncmp(const char *s1, const char *s2, size_t n)",
    doc: "Compares at most n characters, stopping at a NUL.",
    args: [{ name: "s1", kind: "str", value: "apple" }, { name: "s2", kind: "str", value: "apricot" }, { name: "n", kind: "size", value: "5" }],
    run(h, a) {
      const n = int(a.n), x = enc(a.s1 + "\0"), y = enc(a.s2 + "\0");
      let r = 0;
      for (let i = 0; i < n; i++) { r = x[i] - y[i]; if (r || !x[i]) break; }
      return { c: sign(h.lib.ft_strncmp(h.str(a.s1), h.str(a.s2), n)), ref: sign(r) };
    },
  },
  {
    name: "ft_strdup", group: "Strings", proto: "char *ft_strdup(const char *s)",
    doc: "Returns a malloc'd copy of s.",
    args: [{ name: "s", kind: "str", value: "copy me" }],
    run(h, a) { return { c: q(h.read(h.adopt(h.lib.ft_strdup(h.str(a.s))))), ref: q(a.s) }; },
  },
  {
    name: "ft_substr", group: "Strings", proto: "char *ft_substr(char const *s, unsigned int start, size_t len)",
    doc: "Returns a new string of at most len characters of s, starting at start. Past the end it returns \"\".",
    args: [{ name: "s", kind: "str", value: "hello world" }, { name: "start", kind: "size", value: "6" }, { name: "len", kind: "size", value: "5" }],
    run(h, a) {
      const b = enc(a.s), st = int(a.start), n = int(a.len);
      const ref = st >= b.length ? "" : new TextDecoder().decode(b.subarray(st, st + n));
      return { c: q(h.read(h.adopt(h.lib.ft_substr(h.str(a.s), st, n)))), ref: q(ref) };
    },
  },
  {
    name: "ft_strjoin", group: "Strings", proto: "char *ft_strjoin(char const *s1, char const *s2)",
    doc: "Returns a new string: s1 followed by s2.",
    args: [{ name: "s1", kind: "str", value: "lib" }, { name: "s2", kind: "str", value: "ft" }],
    run(h, a) { return { c: q(h.read(h.adopt(h.lib.ft_strjoin(h.str(a.s1), h.str(a.s2))))), ref: q(a.s1 + a.s2) }; },
  },
  {
    name: "ft_strtrim", group: "Strings", proto: "char *ft_strtrim(char const *s1, char const *set)",
    doc: "Returns a copy of s1 without the characters in set at its start and end.",
    args: [{ name: "s1", kind: "str", value: "--==hello==--" }, { name: "set", kind: "str", value: "-=" }],
    run(h, a) {
      const set = new Set(a.set);
      let i = 0, j = a.s1.length;
      while (i < j && set.has(a.s1[i])) i++;
      while (j > i && set.has(a.s1[j - 1])) j--;
      return { c: q(h.read(h.adopt(h.lib.ft_strtrim(h.str(a.s1), h.str(a.set))))), ref: q(a.s1.slice(i, j)) };
    },
  },
  {
    name: "ft_split", group: "Strings", proto: "char **ft_split(char const *s, char c)",
    doc: "Splits s on the character c into a NULL-terminated array of new strings. Empty words are skipped.",
    args: [{ name: "s", kind: "str", value: "  split  these   words " }, { name: "c", kind: "char", value: " " }],
    run(h, a) {
      const c = ch(a.c), arr = h.adopt(h.lib.ft_split(h.str(a.s), c)), words: string[] = [];
      for (let i = 0; arr; i++) { const w = h.u32(arr, i); if (!w) break; h.adopt(w); words.push(h.read(w)!); }
      const ref = c ? a.s.split(String.fromCharCode(c)).filter(Boolean) : a.s ? [a.s] : [];
      return { c: JSON.stringify(words), ref: JSON.stringify(ref), words };
    },
  },
  {
    name: "ft_strmapi", group: "Strings", proto: "char *ft_strmapi(char const *s, char (*f)(unsigned int, char))",
    doc: "Returns a new string with f(index, char) applied to each character. Pick f below.",
    args: [{ name: "s", kind: "str", value: "Hello World" }, { name: "f (0 upper, 1 alternate, 2 rot13, 3 shift by index)", kind: "int", value: "1" }],
    run(h, a) {
      const id = int(a["f (0 upper, 1 alternate, 2 rot13, 3 shift by index)"]);
      const f = [(_i: number, c: string) => c.toUpperCase(), (i: number, c: string) => (i % 2 ? c.toLowerCase() : c.toUpperCase()),
        (_i: number, c: string) => c.replace(/[a-z]/i, (x) => String.fromCharCode(((x.toLowerCase().charCodeAt(0) - 97 + 13) % 26) + (x <= "Z" ? 65 : 97))),
        (i: number, c: string) => String.fromCharCode((c.charCodeAt(0) + i) & 0xff)][id] ?? ((_i: number, c: string) => c.toUpperCase());
      return { c: q(h.read(h.adopt(h.lib.ft_strmapi(h.str(a.s), h.lib.playground_mapper(id))))), ref: q([...a.s].map((c, i) => f(i, c)).join("")) };
    },
  },
  // Conversion
  {
    name: "ft_atoi", group: "Conversion", proto: "int ft_atoi(const char *str)",
    doc: "Skips whitespace, reads one optional sign, then digits. Stops at the first non-digit.",
    args: [{ name: "str", kind: "str", value: "  \t-42abc" }],
    run(h, a) {
      const m = /^[\t\n\v\f\r ]*([+-]?)(\d*)/.exec(a.str)!;
      const v = m[2] ? Number(BigInt.asIntN(32, BigInt(m[1] === "-" ? "-" + m[2] : m[2]))) : 0;
      return { c: String(h.lib.ft_atoi(h.str(a.str))), ref: String(v) };
    },
  },
  {
    name: "ft_itoa", group: "Conversion", proto: "char *ft_itoa(int n)",
    doc: "Returns n as a new decimal string. Handles INT_MIN.",
    args: [{ name: "n", kind: "int", value: "-2147483648" }],
    run(h, a) { const n = int(a.n); return { c: q(h.read(h.adopt(h.lib.ft_itoa(n)))), ref: q(String(n)) }; },
  },
  // Characters
  pred("ft_isalpha", isAlpha, "Letter, A to Z or a to z."),
  pred("ft_isdigit", isDigit, "Digit, 0 to 9."),
  pred("ft_isalnum", (c) => isAlpha(c) || isDigit(c), "Letter or digit."),
  pred("ft_isascii", (c) => c >= 0 && c <= 127, "0 to 127."),
  pred("ft_isprint", (c) => c >= 32 && c <= 126, "Printable, space to ~."),
  conv("ft_toupper", (c) => (c >= 97 && c <= 122 ? c - 32 : c), "Lower case letter to upper case; anything else unchanged."),
  conv("ft_tolower", (c) => (c >= 65 && c <= 90 ? c + 32 : c), "Upper case letter to lower case; anything else unchanged."),
  // Output
  {
    name: "ft_putnbr_fd", group: "Output", proto: "void ft_putnbr_fd(int n, int fd)",
    doc: "Writes n in decimal to the file descriptor fd, with write(2). Here fd 1 goes to the output box.",
    args: [{ name: "n", kind: "int", value: "-2147483648" }],
    run(h, a) { h.out = ""; h.lib.ft_putnbr_fd(int(a.n), 1); return { c: q(h.out), ref: q(String(int(a.n))), out: h.out }; },
  },
  {
    name: "ft_putendl_fd", group: "Output", proto: "void ft_putendl_fd(char *s, int fd)",
    doc: "Writes s and a newline to fd.",
    args: [{ name: "s", kind: "str", value: "hello" }],
    run(h, a) { h.out = ""; h.lib.ft_putendl_fd(h.str(a.s), 1); return { c: q(h.out), ref: q(a.s + "\n"), out: h.out }; },
  },
  // Lists
  {
    name: "ft_lstmap", group: "Lists", proto: "t_list *ft_lstmap(t_list *lst, void *(*f)(void *), void (*del)(void *))",
    doc: "Builds a list with ft_lstnew and ft_lstadd_back from the comma-separated items, then ft_lstsize, ft_lstlast and ft_lstmap with an upper-casing f. Both lists are freed with ft_lstclear.",
    args: [{ name: "items", kind: "str", value: "alpha,beta,gamma" }],
    run(h, a) {
      const items = a.items.split(",").filter(Boolean);
      const head = h.alloc(4); h.bytes.fill(0, head, head + 4);
      for (const it of items) h.lib.ft_lstadd_back(head, h.lib.ft_lstnew(h.lib.ft_strdup(h.str(it))));
      const first = h.u32(head, 0);
      const walk = (p: number) => { const out: string[] = []; for (; p; p = h.u32(p, 1)) out.push(h.read(h.u32(p, 0)) ?? "NULL"); return out; };
      const size = h.lib.ft_lstsize(first), last = h.lib.ft_lstlast(first);
      const mapped = h.lib.ft_lstmap(first, h.lib.playground_list_upper(), h.lib.playground_list_del());
      const list = walk(mapped);
      const lastItem = last ? h.read(h.u32(last, 0)) : null;
      const m2 = h.alloc(4); new Uint32Array(h.lib.memory.buffer, m2, 1)[0] = mapped;
      h.lib.ft_lstclear(head, h.lib.playground_list_del());
      h.lib.ft_lstclear(m2, h.lib.playground_list_del());
      return { c: `size ${size}, last ${q(lastItem)}, map ${JSON.stringify(list)}`, ref: `size ${items.length}, last ${q(items.at(-1) ?? null)}, map ${JSON.stringify(items.map((s) => s.toUpperCase()))}`, list };
    },
  },
];
