# libft

A C utility library written from scratch: the memory and string functions of the C standard library, allocating string helpers (`split`, `trim`, `join`, `itoa`), number conversion in any base, `ft_printf`, `get_next_line`, output helpers, and a singly linked list with sorting. 80 functions; every other C project here vendors it at a pinned release.

> Personal learning project: reimplementing the basics to understand them.

**[Try every function in the browser](https://mlrcbsousa.github.io/libft/demo/)** (the real C, compiled to WebAssembly) · **[Documentation](https://mlrcbsousa.github.io/libft/)**

[![Tests](https://github.com/mlrcbsousa/libft/actions/workflows/test.yml/badge.svg)](https://github.com/mlrcbsousa/libft/actions/workflows/test.yml)
[![Docs](https://github.com/mlrcbsousa/libft/actions/workflows/pages.yml/badge.svg)](https://github.com/mlrcbsousa/libft/actions/workflows/pages.yml)

![The playground running ft_split in WebAssembly](docs/assets/playground.png)

## Quick start

```bash
make         # libft.a, all 80 functions
make test    # every function against libc, with AddressSanitizer and UBSan
make help    # all targets
```

```c
#include "libft.h"

int main(void)
{
    char **words = ft_split("hello from libft", ' ');

    for (int i = 0; words[i]; i++)
        ft_putendl_fd(words[i], 1);
}
```

```bash
cc main.c -Iinclude -L. -lft
```

## Functions

| Group | Functions |
|-------|-----------|
| Memory | `memset` `bzero` `memcpy` `memccpy` `memmove` `memchr` `memcmp` `calloc` |
| Strings | `strlen` `strlcpy` `strlcat` `strchr` `strrchr` `strnstr` `strncmp` `strdup` `strcpy` `substr` `strjoin` `strtrim` `split` `strmapi` |
| Characters | `isalpha` `isdigit` `isalnum` `isascii` `isprint` `isspace` `toupper` `tolower` |
| Checks | `isnumber` `isnumber_u` `isfloat` `ternary` |
| Conversion | `atoi` `atol` `atof` `itoa` `uitoa` `ultoa_base` |
| Math | `abs` `fabs` `pow` `ullen` `ullen_base` |
| More strings | `strcmp` `streq` `strnchr` `strslen` `strsfree` `get_next_line` |
| Output | `printf` `putchar` `putstr` `putendl` `putnbr_base` `putchar_fd` `putstr_fd` `putendl_fd` `putnbr_fd` |
| Lists | `lstnew` `lstadd_front` `lstadd_back` `lstsize` `lstlast` `lstdelone` `lstclear` `lstiter` `lstmap` `lstat` `lstfind` `lstdup` `lstdup_int` `lstsort` `islstsorted_int` `lstmax_int` `lstmin_int` |
| Files | `isfile` `isfile_ext` |

All are prefixed `ft_`. Prototypes and behaviour: [function reference](https://mlrcbsousa.github.io/libft/functions/).

## Use it in a project

```bash
curl -fsSL https://raw.githubusercontent.com/mlrcbsousa/libft/v2.0.0/sync.sh | sh -s 2.0.0   # vendors ./libft, writes libft.lock
sh libft/sync.sh --check                                                                    # in CI: fails if the copy drifted
```

Change functions here, release, and re-sync; never edit a project's copy. See [CHANGELOG.md](CHANGELOG.md) and the [guide](https://mlrcbsousa.github.io/libft/projects/).

## Tests

`make test` builds `tests/test.c` with AddressSanitizer and UBSan and compares each function with glibc (or a reference where glibc has none): every `ctype` value, every byte of every buffer, overlapping moves, buffer sizes around the string length, `INT_MIN`, empty strings and lists.

## Browser playground

`web/` compiles the same C sources with `clang --target=wasm32`, with no emscripten: `web/wasm/runtime.c` supplies `malloc`, `free` and `write`. The page shows the C result next to a reference, the bytes each call wrote, and whether every allocation was freed. Build it with `make web` (needs clang and lld).
