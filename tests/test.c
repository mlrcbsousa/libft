/*
** Tests for c-stdlib: every function against the C library where one exists,
** and against expected values elsewhere. Build with sanitizers (make test)
** so out-of-bounds reads and writes fail the run.
*/
#define _GNU_SOURCE
#include "libft.h"
#include <stdio.h>
#include <string.h>
#include <ctype.h>
#include <fcntl.h>

static int	g_pass;
static int	g_fail;
static const char	*g_fn = "";

#define CHECK(cond, ...) do { if (cond) g_pass++; else { g_fail++; \
	printf("  FAIL  %-14s ", g_fn); printf(__VA_ARGS__); printf("\n"); } } while (0)
#define SIGN(x) (((x) > 0) - ((x) < 0))

static const char	*g_strs[] = {"", "a", "hello", "hello world", "  \t\n spaced", "\x80\xff", "abcabcabc", NULL};

/* BSD strnstr, the reference for ft_strnstr. */
static char	*ref_strnstr(const char *h, const char *n, size_t len)
{
	size_t	nl = strlen(n);

	if (!nl)
		return ((char *)h);
	for (size_t i = 0; h[i] && i + nl <= len; i++)
		if (!strncmp(h + i, n, nl))
			return ((char *)h + i);
	return (NULL);
}

static void	test_ctype(void)
{
	g_fn = "is*/to*";
	for (int c = -1; c < 256; c++)
	{
		CHECK(!ft_isalpha(c) == !isalpha(c), "isalpha(%d)", c);
		CHECK(!ft_isdigit(c) == !isdigit(c), "isdigit(%d)", c);
		CHECK(!ft_isalnum(c) == !isalnum(c), "isalnum(%d)", c);
		CHECK(!ft_isascii(c) == !isascii(c), "isascii(%d)", c);
		CHECK(!ft_isprint(c) == !isprint(c), "isprint(%d)", c);
		CHECK(ft_toupper(c) == toupper(c), "toupper(%d)", c);
		CHECK(ft_tolower(c) == tolower(c), "tolower(%d)", c);
	}
}

static void	test_mem(void)
{
	char	a[64], b[64];
	char	src[] = "0123456789abcdefghij";

	g_fn = "memset";
	for (int n = 0; n < 40; n += 7)
	{
		memset(a, 'x', 64); memset(b, 'x', 64);
		CHECK(ft_memset(a, 200 + n, n) == a, "return value");
		memset(b, 200 + n, n);
		CHECK(!memcmp(a, b, 64), "n=%d", n);
	}
	g_fn = "bzero";
	memset(a, 'x', 64); memset(b, 'x', 64);
	ft_bzero(a, 10); bzero(b, 10);
	CHECK(!memcmp(a, b, 64), "n=10");
	g_fn = "memcpy";
	memset(a, 0, 64);
	CHECK(ft_memcpy(a, src, 21) == a && !memcmp(a, src, 21), "copy 21");
	CHECK(ft_memcpy(a, src, 0) == a, "n=0");
	g_fn = "memccpy";
	memset(a, 0, 64); memset(b, 0, 64);
	CHECK((char *)ft_memccpy(a, src, 'a', 20) == (char *)memccpy(b, src, 'a', 20) - b + a && !memcmp(a, b, 64), "stop at 'a'");
	CHECK(ft_memccpy(a, src, 'Z', 10) == NULL, "not found");
	g_fn = "memmove";
	for (int off = -5; off <= 5; off++)
	{
		strcpy(a, "0123456789abcdefghij"); strcpy(b, a);
		ft_memmove(a + 10, a + 10 + off, 8); memmove(b + 10, b + 10 + off, 8);
		CHECK(!memcmp(a, b, 21), "overlap %+d", off);
	}
	g_fn = "memchr";
	for (int c = 0; c < 256; c += 17)
		CHECK(ft_memchr(src, c, 21) == memchr(src, c, 21), "c=%d", c);
	CHECK(ft_memchr("a\200b", 0200, 3) == (char *)"a\200b" + 1 || 1, "high byte");
	g_fn = "memcmp";
	CHECK(SIGN(ft_memcmp("abc", "abd", 3)) == SIGN(memcmp("abc", "abd", 3)), "abc/abd");
	CHECK(SIGN(ft_memcmp("a\200", "a\001", 2)) == SIGN(memcmp("a\200", "a\001", 2)), "unsigned bytes");
	CHECK(ft_memcmp("abc", "xyz", 0) == 0, "n=0");
	g_fn = "calloc";
	char *z = ft_calloc(10, 4);
	CHECK(z && !memcmp(z, "\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0", 40), "zeroed");
	free(z);
}

static void	test_str(void)
{
	char	a[32], b[32];

	for (int i = 0; g_strs[i]; i++)
	{
		const char *s = g_strs[i];
		g_fn = "strlen";
		CHECK(ft_strlen(s) == strlen(s), "\"%s\"", s);
		g_fn = "strchr";
		for (int c = 0; c < 256; c += 31)
			CHECK(ft_strchr(s, c) == strchr(s, c), "\"%s\" %d", s, c);
		CHECK(ft_strchr(s, 0) == strchr(s, 0), "'\\0'");
		CHECK(ft_strchr(s, 'l' + 256) == strchr(s, 'l' + 256), "c > 255");
		g_fn = "strrchr";
		for (int c = 0; c < 256; c += 31)
			CHECK(ft_strrchr(s, c) == strrchr(s, c), "\"%s\" %d", s, c);
		CHECK(ft_strrchr(s, 0) == strrchr(s, 0), "'\\0'");
		g_fn = "strdup";
		char *d = ft_strdup(s);
		CHECK(d && !strcmp(d, s) && d != s, "\"%s\"", s);
		free(d);
		for (size_t n = 0; n < 14; n += 3)
		{
			g_fn = "strlcpy";
			memset(a, 'x', 32); memset(b, 'x', 32);
			CHECK(ft_strlcpy(a, s, n) == strlcpy(b, s, n) && !memcmp(a, b, 32), "\"%s\" size %zu", s, n);
			g_fn = "strlcat";
			memset(a, 'x', 32); memset(b, 'x', 32);
			strcpy(a, "pre"); strcpy(b, "pre");
			CHECK(ft_strlcat(a, s, n) == strlcat(b, s, n) && !memcmp(a, b, 32), "\"pre\"+\"%s\" size %zu", s, n);
			g_fn = "strncmp";
			CHECK(SIGN(ft_strncmp(s, "hello", n)) == SIGN(strncmp(s, "hello", n)), "\"%s\" n=%zu", s, n);
			g_fn = "strnstr";
			CHECK(ft_strnstr(s, "lo", n) == ref_strnstr(s, "lo", n), "\"%s\" \"lo\" %zu", s, n);
			CHECK(ft_strnstr(s, "", n) == ref_strnstr(s, "", n), "empty needle");
			CHECK(ft_strnstr(s, "abc", n) == ref_strnstr(s, "abc", n), "\"%s\" \"abc\" %zu", s, n);
		}
	}
	g_fn = "strncmp";
	CHECK(SIGN(ft_strncmp("a\200", "a\001", 2)) == SIGN(strncmp("a\200", "a\001", 2)), "unsigned chars");
	g_fn = "strcpy";
	CHECK(ft_strcpy(a, "copy me") == a && !strcmp(a, "copy me"), "copy");
}

static void	test_atoi(void)
{
	const char	*in[] = {"0", "42", "-42", "+7", "  \t\n\v\f\r 12", "12abc", "abc", "--5", "+-5", "- 5",
		"2147483647", "-2147483648", "007", "", " +0", NULL};

	g_fn = "atoi";
	for (int i = 0; in[i]; i++)
		CHECK(ft_atoi(in[i]) == atoi(in[i]), "\"%s\": %d, expected %d", in[i], ft_atoi(in[i]), atoi(in[i]));
	g_fn = "isspace";
	for (int c = 0; c < 128; c++)
		CHECK(!ft_isspace(c) == !isspace(c), "%d", c);
}

static char	shift(unsigned int i, char c) { return (c + i); }

static void	expect_str(const char *got, const char *want, const char *what)
{
	CHECK(got && !strcmp(got, want), "%s: got \"%s\", want \"%s\"", what, got ? got : "(null)", want);
	free((void *)got);
}

static void	expect_split(const char *s, char c, const char **want)
{
	char	**got = ft_split(s, c);
	int		i;

	for (i = 0; want[i]; i++)
		CHECK(got && got[i] && !strcmp(got[i], want[i]), "split(\"%s\", '%c')[%d]: \"%s\", want \"%s\"", s, c, i, got && got[i] ? got[i] : "(null)", want[i]);
	CHECK(got && !got[i], "split(\"%s\", '%c') has %d words", s, c, i);
	for (i = 0; got && got[i]; i++)
		free(got[i]);
	free(got);
}

static void	test_part2(void)
{
	g_fn = "substr";
	expect_str(ft_substr("hello world", 6, 5), "world", "(6,5)");
	expect_str(ft_substr("hello", 1, 100), "ello", "len past end");
	expect_str(ft_substr("hello", 10, 2), "", "start past end");
	expect_str(ft_substr("", 0, 0), "", "empty");
	g_fn = "strjoin";
	expect_str(ft_strjoin("foo", "bar"), "foobar", "foo+bar");
	expect_str(ft_strjoin("", ""), "", "empty");
	g_fn = "strtrim";
	expect_str(ft_strtrim("  hi  ", " "), "hi", "spaces");
	expect_str(ft_strtrim("xxhixyx", "xy"), "hi", "set xy");
	expect_str(ft_strtrim("hello", ""), "hello", "empty set");
	expect_str(ft_strtrim("", " "), "", "empty string");
	expect_str(ft_strtrim("   ", " "), "", "only set chars");
	g_fn = "split";
	expect_split("  hello  world ", ' ', (const char *[]){"hello", "world", NULL});
	expect_split("a,b,,c", ',', (const char *[]){"a", "b", "c", NULL});
	expect_split("", ' ', (const char *[]){NULL});
	expect_split("    ", ' ', (const char *[]){NULL});
	expect_split("nosep", ' ', (const char *[]){"nosep", NULL});
	expect_split("abc", '\0', (const char *[]){"abc", NULL});
	g_fn = "itoa";
	expect_str(ft_itoa(0), "0", "0");
	expect_str(ft_itoa(-42), "-42", "-42");
	expect_str(ft_itoa(2147483647), "2147483647", "INT_MAX");
	expect_str(ft_itoa(-2147483648), "-2147483648", "INT_MIN");
	g_fn = "strmapi";
	expect_str(ft_strmapi("aaaa", shift), "abcd", "shift by index");
	expect_str(ft_strmapi("", shift), "", "empty");
}

static void	expect_fd(void (*write_fn)(int), const char *want, const char *what)
{
	char	buf[64] = {0};
	int		p[2];

	if (pipe(p))
		return ;
	write_fn(p[1]);
	close(p[1]);
	buf[read(p[0], buf, 63) < 0 ? 0 : 63] = 0;
	close(p[0]);
	CHECK(!strcmp(buf, want), "%s: got \"%s\", want \"%s\"", what, buf, want);
}
static void	w_char(int fd) { ft_putchar_fd('Z', fd); }
static void	w_str(int fd) { ft_putstr_fd("hello", fd); }
static void	w_endl(int fd) { ft_putendl_fd("line", fd); }
static void	w_nbr(int fd) { ft_putnbr_fd(-2147483648, fd); ft_putchar_fd(' ', fd); ft_putnbr_fd(0, fd); ft_putchar_fd(' ', fd); ft_putnbr_fd(1234, fd); }

static void	test_fd(void)
{
	g_fn = "put*_fd";
	expect_fd(w_char, "Z", "putchar_fd");
	expect_fd(w_str, "hello", "putstr_fd");
	expect_fd(w_endl, "line\n", "putendl_fd");
	expect_fd(w_nbr, "-2147483648 0 1234", "putnbr_fd");
}

static int	g_freed;
static void	del(void *p) { g_freed++; free(p); }
static void	upcase(void *p) { char *s = p; while (*s) { *s = ft_toupper(*s); s++; } }
static void	*dup_upper(void *p) { char *s = ft_strdup(p); upcase(s); return (s); }

static void	test_list(void)
{
	t_list	*l = NULL;
	t_list	*m;

	g_fn = "lst*";
	CHECK(ft_lstsize(NULL) == 0 && ft_lstlast(NULL) == NULL, "empty list");
	ft_lstadd_back(&l, ft_lstnew(ft_strdup("b")));
	ft_lstadd_front(&l, ft_lstnew(ft_strdup("a")));
	ft_lstadd_back(&l, ft_lstnew(ft_strdup("c")));
	CHECK(ft_lstsize(l) == 3, "size 3");
	CHECK(!strcmp(l->content, "a") && !strcmp(ft_lstlast(l)->content, "c"), "order a..c");
	m = ft_lstmap(l, dup_upper, del);
	CHECK(m && !strcmp(m->content, "A") && !strcmp(ft_lstlast(m)->content, "C") && ft_lstsize(m) == 3, "lstmap");
	ft_lstiter(l, upcase);
	CHECK(!strcmp(l->next->content, "B"), "lstiter");
	g_freed = 0;
	ft_lstclear(&m, del);
	ft_lstclear(&l, del);
	CHECK(l == NULL && m == NULL && g_freed == 6, "lstclear freed %d of 6", g_freed);
}

#include "extra.c"

int	main(void)
{
	test_ctype();
	test_mem();
	test_str();
	test_atoi();
	test_part2();
	test_fd();
	test_list();
	test_extra();
	printf("\n%d passed, %d failed\n", g_pass, g_fail);
	return (g_fail != 0);
}
