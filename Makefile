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
CC		= cc
RM		= rm -f
AR		= ar rc

NAME	= libft.a
VERSION	= $(shell cat VERSION)

# Sources live in src/<category>/: boolean convert file list math memory print string.
SRCS	= $(sort $(wildcard src/*/*.c))
OBJDIR	= obj
OBJS	= $(SRCS:src/%.c=$(OBJDIR)/%.o)
INC		= -Iinclude
HEADERS	= $(wildcard include/*.h)

${NAME}:	${OBJS}
			${AR} $@ $^
			ranlib $@

$(OBJDIR)/%.o:	src/%.c ${HEADERS}
			@mkdir -p $(dir $@)
			${CC} ${CFLAGS} ${INC} -c $< -o $@

all:		${NAME}

bonus:		${NAME}  ## kept for old Makefiles: everything is in libft.a now

clean:
			${RM} -r ${OBJDIR}

fclean: 	clean
			${RM} ${NAME} tests/run
			${RM} -r site web/dist website/out website/.next dist

re: 		fclean all

test:		## run tests/test.c against libc, with AddressSanitizer and UBSan
			${CC} ${CFLAGS} -g -fsanitize=address,undefined -fno-sanitize-recover=undefined \
				${INC} tests/test.c ${SRCS} -o tests/run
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
