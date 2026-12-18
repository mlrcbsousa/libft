/* Tests for the functions added in v2 (merged from the copies that later
** projects carried). Included by tests/test.c; uses its CHECK and g_fn. */
#include <fcntl.h>
#include <math.h>

/* Run fn with stdout sent to a pipe; return what it wrote. */
static const char	*capture(void (*fn)(void))
{
	static char	buf[256];
	int			p[2], saved;
	ssize_t		n;

	if (pipe(p))
		return ("");
	saved = dup(1);
	dup2(p[1], 1);
	fn();
	dup2(saved, 1);
	close(saved);
	close(p[1]);
	n = read(p[0], buf, sizeof buf - 1);
	buf[n < 0 ? 0 : n] = 0;
	close(p[0]);
	return (buf);
}
static void	o_putchar(void) { ft_putchar('x'); }
static void	o_putstr(void) { ft_putstr("hi there"); }
static void	o_putendl(void) { ft_putendl("line"); }
static void	o_base(void) { ft_putnbr_base(255, HEX); ft_putchar(' '); ft_putnbr_base(-10, DECIMAL); ft_putchar(' '); ft_putnbr_base(5, BINARY); ft_putchar(' '); ft_putnbr_base(0, OCTAL); }
static void	o_printf(void) { ft_printf("%c|%s|%d|%i|%u|%x|%X|%%|%p", 'a', "str", -42, 7, 4294967295u, 255u, 255u, (void *)0x1000); }

static t_list	*int_list(const int *v, size_t n)
{
	t_list	*l = NULL;
	int		*p;

	for (size_t i = 0; i < n; i++)
	{
		p = malloc(sizeof *p);
		*p = v[i];
		ft_lstadd_back(&l, ft_lstnew(p));
	}
	return (l);
}
static int	cmp_int(void *a, void *b) { return (*(int *)a == *(int *)b); }

static void	test_extra(void)
{
	char	*s;
	char	**strs;
	t_list	*l, *d;
	int		key = 7, missing = 99;

	g_fn = "is*";
	CHECK(ft_isspace(' ') && ft_isspace('\t') && ft_isspace('\n') && ft_isspace('\v') && ft_isspace('\f') && ft_isspace('\r'), "isspace whitespace");
	CHECK(!ft_isspace('a') && !ft_isspace(0), "isspace other");
	CHECK(ft_isnumber("42") && ft_isnumber("-42") && ft_isnumber("0"), "isnumber yes");
	CHECK(!ft_isnumber("") && !ft_isnumber("-") && !ft_isnumber("4a") && !ft_isnumber("+1") && !ft_isnumber("--1"), "isnumber no");
	CHECK(ft_isnumber_u("123") && !ft_isnumber_u("-1") && !ft_isnumber_u(""), "isnumber_u");
	CHECK(ft_isfloat("1.5") && ft_isfloat("-0.25") && ft_isfloat("3") && ft_isfloat(".5"), "isfloat yes");
	CHECK(!ft_isfloat("") && !ft_isfloat("1.") && !ft_isfloat("1.2.3") && !ft_isfloat("-") && !ft_isfloat("a"), "isfloat no");
	CHECK(ft_ternary(1, 10, 20) == 10 && ft_ternary(0, 10, 20) == 20, "ternary");

	g_fn = "convert";
	CHECK(ft_atol("9223372036854775807") == LONG_MAX && ft_atol("-42") == -42 && ft_atol("  +7") == 7, "atol");
	CHECK(ft_atol("-9223372036854775808") == LONG_MIN && ft_atol("9223372036854775808") == -1 && ft_atol("-9223372036854775809") == 0, "atol limits and overflow");
	CHECK(fabs(ft_atof("3.25") - 3.25) < 1e-9 && fabs(ft_atof("-0.5") + 0.5) < 1e-9 && ft_atof("2") == 2.0, "atof %f %f", ft_atof("3.25"), ft_atof("-0.5"));
	s = ft_uitoa(4294967295u); CHECK(s && !strcmp(s, "4294967295"), "uitoa max"); free(s);
	s = ft_uitoa(0); CHECK(s && !strcmp(s, "0"), "uitoa 0"); free(s);
	s = ft_ultoa_base(255, HEX); CHECK(s && !strcmp(s, "ff"), "ultoa_base hex"); free(s);
	s = ft_ultoa_base(ULONG_MAX, HEXU); CHECK(s && !strcmp(s, "FFFFFFFFFFFFFFFF"), "ultoa_base max"); free(s);
	s = ft_ultoa_base(5, BINARY); CHECK(s && !strcmp(s, "101"), "ultoa_base binary"); free(s);

	g_fn = "math";
	CHECK(ft_abs(-5) == 5 && ft_abs(5) == 5 && ft_abs(0) == 0, "abs");
	CHECK(ft_fabs(-2.5) == 2.5 && ft_fabs(1.0) == 1.0, "fabs");
	CHECK(ft_pow(2, 10) == 1024 && ft_pow(3, 0) == 1 && ft_pow(-2, 3) == -8, "pow");
	CHECK(ft_ullen(0) == 1 && ft_ullen(9) == 1 && ft_ullen(10) == 2 && ft_ullen(ULONG_MAX) == 20, "ullen");
	CHECK(ft_ullen_base(255, 16) == 2 && ft_ullen_base(256, 16) == 3 && ft_ullen_base(0, 2) == 1, "ullen_base");

	g_fn = "string";
	CHECK(ft_strcmp("abc", "abc") == 0 && ft_strcmp("abc", "abd") < 0 && ft_strcmp("b", "a") > 0 && ft_strcmp("", "a") < 0, "strcmp");
	CHECK(SIGN(ft_strcmp("\x80", "a")) == SIGN(strcmp("\x80", "a")), "strcmp unsigned bytes");
	CHECK(ft_streq("same", "same") && !ft_streq("a", "b") && !ft_streq(NULL, "a") && !ft_streq("a", NULL), "streq");
	{ char buf[16]; CHECK(ft_strcpy(buf, "copy") == buf && !strcmp(buf, "copy"), "strcpy"); }
	CHECK(ft_strnchr("hello", 'l') == 2 && ft_strnchr("hello", 'z') == -1 && ft_strnchr("cspdiuxX%", '%') == 8, "strnchr");
	strs = ft_split("a b c", ' ');
	CHECK(ft_strslen(strs) == 3, "strslen %zu", ft_strslen(strs));
	ft_strsfree(strs);

	g_fn = "print";
	CHECK(!strcmp(capture(o_putchar), "x"), "putchar");
	CHECK(!strcmp(capture(o_putstr), "hi there"), "putstr");
	CHECK(!strcmp(capture(o_putendl), "line\n"), "putendl");
	CHECK(!strcmp(capture(o_base), "ff -10 101 0"), "putnbr_base got \"%s\"", capture(o_base));
	CHECK(!strcmp(capture(o_printf), "a|str|-42|7|4294967295|ff|FF|%|0x1000"), "ft_printf got \"%s\"", capture(o_printf));

	g_fn = "list";
	{
		static const int	v[] = {5, 3, 9, 7, 1};
		l = int_list(v, 5);
		CHECK(*(int *)ft_lstat(l, 2)->content == 9 && ft_lstat(l, 0) == l, "lstat");
		CHECK(*(int *)ft_lstmax_int(l) == 9 && *(int *)ft_lstmin_int(l) == 1, "lstmax/min");
		CHECK(ft_lstfind(l, &key, cmp_int) == ft_lstat(l, 3) && ft_lstfind(l, &missing, cmp_int) == NULL, "lstfind");
		CHECK(!ft_islstsorted_int(l), "islstsorted no");
		d = ft_lstdup_int(l);
		CHECK(d && d != l && ft_lstsize(d) == 5 && d->content != l->content && *(int *)d->content == 5, "lstdup_int deep copy");
		ft_lstsort(d, 0, ft_lstsize(d) - 1);
		CHECK(ft_islstsorted_int(d) && *(int *)d->content == 1 && *(int *)ft_lstlast(d)->content == 9, "lstsort");
		CHECK(*(int *)l->content == 5, "lstsort left the original alone");
		ft_lstclear(&d, free);
		d = ft_lstdup(l);
		CHECK(d && ft_lstsize(d) == 5 && d->content == l->content, "lstdup shallow copy");
		while (d) { t_list *n = d->next; free(d); d = n; }
		ft_lstclear(&l, free);
	}

	g_fn = "file";
	{
		char	path[] = "/tmp/libft_testXXXXXX";
		int		fd = mkstemp(path);
		char	*line;
		int		r, fds[10];

		CHECK(fd >= 0 && write(fd, "first\nsecond\nlast", 17) == 17, "setup");
		close(fd);
		CHECK(ft_isfile(path) && !ft_isfile("/nonexistent/x"), "isfile");
		CHECK(ft_isfile_ext("map.cub", ".cub") && !ft_isfile_ext("map.txt", ".cub") && !ft_isfile_ext(".cub", ".cub"), "isfile_ext");
		/* open a few files first, so the test fd is well above 7 */
		for (int i = 0; i < 10; i++) fds[i] = open("/dev/null", O_RDONLY);
		fd = open(path, O_RDONLY);
		g_fn = "get_next_line";
		r = get_next_line(fd, &line); CHECK(r == 1 && !strcmp(line, "first"), "line 1 (fd %d): %d \"%s\"", fd, r, line); free(line);
		r = get_next_line(fd, &line); CHECK(r == 1 && !strcmp(line, "second"), "line 2"); free(line);
		r = get_next_line(fd, &line); CHECK(r == 0 && !strcmp(line, "last"), "last line, no newline: %d \"%s\"", r, line); free(line);
		r = get_next_line(fd, &line); CHECK(r == 0 && !strcmp(line, ""), "after EOF"); free(line);
		CHECK(get_next_line(-1, &line) == -1 && get_next_line(fd, NULL) == -1, "bad arguments");
		close(fd);
		for (int i = 0; i < 10; i++) close(fds[i]);
		unlink(path);
	}
}
