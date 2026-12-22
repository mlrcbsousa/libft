/* Freestanding stand-in for the browser build: the library only needs malloc and free. */
#ifndef STDLIB_H
# define STDLIB_H
# include <stddef.h>
# define NULL_ALLOC ((void *)0)
void	*malloc(size_t size);
void	free(void *ptr);
#endif
