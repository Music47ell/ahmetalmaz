import { defineMiddleware } from 'astro:middleware'

// The site is only ever served from its canonical host. `www.` is redirected before
// any origin check runs, so a beacon sent from a stale `www.` tab is upgraded to the
// canonical origin instead of being rejected as "cross-site".
const CANONICAL_HOST = 'ahmetalmaz.com'

const isWww = (hostname: string) => hostname === `www.${CANONICAL_HOST}`

export const onRequest = defineMiddleware((context, next) => {
	if (!isWww(context.url.hostname)) return next()

	const { protocol, pathname, search } = context.url

	return context.redirect(
		`${protocol}//${CANONICAL_HOST}${pathname}${search}`,
		308,
	)
})
