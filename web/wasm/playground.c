/*
** Callbacks the browser playground passes to ft_strmapi and the list
** functions. JavaScript cannot hand C a function pointer, so it asks for one
** of these by number.
*/
#include "libft.h"

static char	upper(unsigned int i, char c) { (void)i; return ((char)ft_toupper(c)); }
static char	alternate(unsigned int i, char c) { return ((char)(i % 2 ? ft_tolower(c) : ft_toupper(c))); }
static char	rot13(unsigned int i, char c)
{
	(void)i;
	if (ft_isalpha(c))
		return ((char)((ft_tolower(c) - 'a' + 13) % 26 + (c >= 'A' && c <= 'Z' ? 'A' : 'a')));
	return (c);
}
static char	shift(unsigned int i, char c) { return ((char)(c + (int)i)); }

typedef char	(*t_mapper)(unsigned int, char);

t_mapper	playground_mapper(int id)
{
	static const t_mapper	mappers[] = {upper, alternate, rot13, shift};

	if (id < 0 || id > 3)
		return (upper);
	return (mappers[id]);
}

static void	*list_upper(void *content)
{
	char	*s;
	int		i;

	s = ft_strdup(content);
	i = 0;
	while (s && s[i])
	{
		s[i] = (char)ft_toupper(s[i]);
		i++;
	}
	return (s);
}

static void	list_del(void *content) { free(content); }

void	*(*playground_list_upper(void))(void *) { return (list_upper); }
void	(*playground_list_del(void))(void *) { return (list_del); }
