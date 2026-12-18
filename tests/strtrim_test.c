#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "libft.h"

static int	check(const char *s, const char *set, const char *want)
{
	char	*got;
	int		ok;

	got = ft_strtrim(s, set);
	ok = got && strcmp(got, want) == 0;
	if (!ok)
		printf("FAIL ft_strtrim(\"%s\", \"%s\") = \"%s\", want \"%s\"\n",
			s, set, got ? got : "(null)", want);
	free(got);
	return (!ok);
}

int	main(void)
{
	int	fails;

	fails = 0;
	fails += check("   ", " ", "");
	fails += check("", " ", "");
	fails += check("  a b  ", " ", "a b");
	fails += check("xxhixx", "x", "hi");
	fails += check("hi", "", "hi");
	if (!fails)
		printf("ok ft_strtrim\n");
	return (fails != 0);
}
