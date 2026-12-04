/**
 * Scroll behaviour for the metal redesign.
 *
 * - Adds `.reveal-ready` only once JS runs, so content is never hidden for
 *   users with JS disabled or a failed script load.
 * - Reveals `[data-reveal]` elements with staggered delays.
 * - Sets `data-scrolled` on the header so it can condense after the hero.
 *
 * All transitions are CSS; this only flips classes. Motion preferences are
 * honoured in CSS (`prefers-reduced-motion`), so reduced-motion users get the
 * final state immediately.
 */
const prefersReducedMotion = () =>
	window.matchMedia('(prefers-reduced-motion: reduce)').matches

const initReveal = () => {
	const items = Array.from(
		document.querySelectorAll<HTMLElement>('[data-reveal]'),
	)
	if (!items.length) return

	if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
		for (const item of items) item.classList.add('is-visible')
		return
	}

	document.documentElement.classList.add('reveal-ready')

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue
				entry.target.classList.add('is-visible')
				observer.unobserve(entry.target)
			}
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
	)

	for (const item of items) {
		// Siblings inside the same group can stagger via data-reveal-delay.
		const delay = item.dataset.revealDelay
		if (delay) item.style.setProperty('--reveal-delay', `${delay}ms`)
		observer.observe(item)
	}
}

const initHeaderState = () => {
	const header = document.querySelector<HTMLElement>('[data-site-header]')
	if (!header) return

	let ticking = false
	const update = () => {
		header.dataset.scrolled = String(window.scrollY > 24)
		ticking = false
	}

	window.addEventListener(
		'scroll',
		() => {
			if (ticking) return
			ticking = true
			requestAnimationFrame(update)
		},
		{ passive: true },
	)

	update()
}

/** Measures the nav links and parks the sliding pill under the active one. */
const initNavIndicator = () => {
	const list = document.querySelector<HTMLElement>('[data-nav-list]')
	const pill = document.querySelector<HTMLElement>('[data-nav-pill]')
	if (!list || !pill) return

	const activate = (link: HTMLElement) => {
		const listBox = list.getBoundingClientRect()
		const box = link.getBoundingClientRect()
		pill.style.width = `${box.width}px`
		pill.style.transform = `translate(${box.left - listBox.left}px, -50%)`
		pill.dataset.visible = 'true'
	}

	const active = list.querySelector<HTMLElement>('[aria-current="page"]')

	const place = () => {
		if (!active) {
			pill.dataset.visible = 'false'
			return
		}
		activate(active)
	}

	// Wait for fonts so measurements match the final layout.
	if (document.fonts?.ready) {
		document.fonts.ready.then(place)
	} else {
		place()
	}

	window.addEventListener('resize', place, { passive: true })

	// Hover slides the pill; leaving returns it to the current page.
	const links = list.querySelectorAll<HTMLElement>('a')
	for (const link of links) {
		link.addEventListener('pointerenter', () => activate(link))
		link.addEventListener('focus', () => activate(link))
	}
	list.addEventListener('pointerleave', place)
}

const init = () => {
	initReveal()
	initHeaderState()
	initNavIndicator()
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', init, { once: true })
} else {
	init()
}

// Re-run after Astro's client-side navigations.
document.addEventListener('astro:after-swap', init)
