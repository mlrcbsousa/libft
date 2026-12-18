# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: msousa <mlrcbsousa@gmail.com>              +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2021/04/12 22:41:56 by msousa            #+#    #+#              #
#    Updated: 2021/04/13 13:00:07 by msousa           ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

CFLAGS	= -Wall -Wextra -Werror
CC		= gcc
RM		= rm -f
AR		= ar rc

NAME	= libft.a

INCDIR	= ./

SRCS	= ft_atoi.c ft_isalpha.c ft_isprint.c ft_memchr.c ft_memmove.c \
		  ft_putendl_fd.c ft_strchr.c ft_strlcat.c ft_strncmp.c ft_strtrim.c \
		  ft_bzero.c ft_isascii.c ft_itoa.c ft_memcmp.c ft_memset.c \
		  ft_putnbr_fd.c ft_strdup.c ft_strlen.c ft_strnstr.c ft_tolower.c \
		  ft_isalnum.c ft_isdigit.c ft_memccpy.c ft_memcpy.c ft_putchar_fd.c \
		  ft_putstr_fd.c ft_strjoin.c ft_strmapi.c ft_strrchr.c ft_toupper.c \
		  ft_substr.c ft_calloc.c ft_strlcpy.c ft_split.c ft_strcpy_bonus.c \
		  ft_isspace_bonus.c
SRCS_B	= ft_lstadd_back.c ft_lstadd_front.c ft_lstclear.c ft_lstdelone.c \
		  ft_lstiter.c ft_lstlast.c ft_lstmap.c ft_lstnew.c ft_lstsize.c

OBJS	= ${SRCS:.c=.o}
OBJS_B	= ${SRCS_B:.c=.o}

${NAME}:	${OBJS}
			${AR} $@ $^
			ranlib $@

bonus:		${OBJS} ${OBJS_B}
			${AR} ${NAME} $^
			ranlib ${NAME}

%.o:%.c		libft.h
			${CC} ${CFLAGS} -c $< -o $@

all:		${NAME}

clean:
			${RM} ${OBJS} ${OBJS_B}

fclean: 	clean
			${RM} ${NAME} tests/run
			${RM} -r site web/dist website/out website/.next

re: 		fclean all

test:		## run tests/test.c against libc, with AddressSanitizer and UBSan
			${CC} ${CFLAGS} -g -fsanitize=address,undefined -fno-sanitize-recover=undefined \
				-I. tests/test.c ${SRCS} ${SRCS_B} -o tests/run
			./tests/run

web:		## browser playground: the C compiled to WebAssembly (needs clang)
			cd web && npm ci && npm run build

docs:		web  ## docs site in site/ (playground at /demo/)
			cd website && npm ci && npm run build
			rm -rf site && cp -r website/out site

docs-serve:	web  ## live-reload docs at http://localhost:3000
			cd website && npm ci && npm run dev

e2e:		docs  ## Playwright on the built site (SITE_URL=... for the live one)
			cd web && npx playwright test

help:		## list targets
			@grep -E '^[a-z0-9-]+:.*##' Makefile | sed 's/:.*##/\t/' | expand -t 14

.PHONY: re clean fclean all bonus test web docs docs-serve e2e help
