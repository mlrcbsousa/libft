# Changelog

## 2.0.3

- The library moved to the `manuel-software` organisation: `sync.sh` fetches from `manuel-software/c-stdlib`
  by default, and the docs link the new addresses. Functions are unchanged from 2.0.2.

## 2.0.2

- Published as c-stdlib: source files carry no school banner, `sync.sh` fetches from `mlrcbsousa/c-stdlib`,
  and the style-checker step is gone. Functions are unchanged from 2.0.1.

## 2.0.1

- `sync.sh <version> <commit>` vendors an exact commit, and `libft.lock` records it as `ref=`, so a
  project can pin the library before the release tag exists. Functions are unchanged from 2.0.0.

## 2.0.0

One library for every C project, merged from the copies that later projects carried.

- 80 functions (was 45), grouped in `src/<category>/`: boolean, convert, file, list, math,
  memory, print, string. Headers in `include/`.
- Added: `ft_printf`, `get_next_line`, `ft_atol`, `ft_atof`, `ft_uitoa`, `ft_ultoa_base`,
  `ft_isnumber`, `ft_isfloat`, `ft_isspace`, `ft_streq`, `ft_strcmp`, `ft_strnchr`,
  `ft_strslen`, `ft_strsfree`, list helpers (`ft_lstat`, `ft_lstfind`, `ft_lstdup`,
  `ft_lstsort`, min/max), math helpers, `ft_isfile`, `ft_isfile_ext`, `ft_put*` to stdout.
- Fixed: `get_next_line` rejected every fd from 7 up (compared with `RLIMIT_NOFILE`, a
  resource id) and leaked on allocation failure; `ft_atol` overflowed a signed integer before
  its overflow check; `ft_printf` passed `va_list` by value, which repeats the first argument
  on WebAssembly, 32-bit x86 and Apple Silicon; `ft_lstfind` used an old-style `()` prototype
  that C23 rejects.
- `make bonus` builds the same `libft.a` as `make`.
- `sync.sh` vendors a release into a project and checks it with `libft.lock`.

## 1.0.0

The original 45 functions (memory, strings, characters, conversion, fd output, lists).
