/**
 * Theme registry.
 *
 * Adding a theme is one object in `themes`. Only `background`, `surface`,
 * `text`, `primary` and `accent` are required; the remaining colours are
 * derived from those, and every theme can override them with an exact shade
 * from its palette. The picker, the pre-paint boot script and the generated
 * CSS all read this list, so there is nothing else to edit.
 *
 * The first entry is the default theme and is also the no-JS fallback.
 */

export interface ThemeColors {
	/** Page background. */
	background: string
	/** Alternating band / secondary background. */
	backgroundAlt?: string
	/** Cards, header glass and raised surfaces. */
	surface: string
	/** Hairlines, dividers and quiet borders. */
	border?: string
	/** Secondary text. */
	muted?: string
	/** Primary text. */
	text: string
	/** Brand green. */
	primary: string
	/** Lighter green used for links and small accents. */
	primarySoft?: string
	/** Darker green used in gradients. */
	primaryDeep?: string
	/** Brand red. */
	accent: string
	/** Lighter red used for small accents. */
	accentSoft?: string
	/** Darker red used in gradients. */
	accentDeep?: string
	/** Text that sits on a primary-coloured surface. */
	onPrimary?: string
	/** Text that sits on an accent-coloured surface. */
	onAccent?: string
	/** Base colour for shadows and glass depth. */
	shadow?: string
}

export interface Theme {
	id: string
	name: string
	scheme: 'light' | 'dark'
	/** Show the dark WebGL hero backdrop. Defaults to true. */
	heroEffect?: boolean
	colors: ThemeColors
}

/**
 * The first theme uses a cream, red, green and charcoal palette.
 */
export const themes: Theme[] = [
	{
		id: 'sage',
		name: 'Sage',
		scheme: 'dark',
		colors: {
			background: '#191b1d',
			backgroundAlt: '#1d2022',
			surface: '#24282a',
			border: '#3a3e3f',
			muted: '#c6c5c2',
			text: '#f7f6f2',
			primary: '#165c48',
			primarySoft: '#5d8e80',
			primaryDeep: '#114133',
			accent: '#c74848',
			accentSoft: '#e36d6d',
			accentDeep: '#9a3333',
			onPrimary: '#f7f6f2',
			onAccent: '#f7f6f2',
			shadow: '#191b1d',
		},
	},
	{
		id: 'scarlet',
		name: 'Scarlet',
		scheme: 'dark',
		// A full red page already carries the hero; the dark shader would
		// turn it into a muddy red/black texture.
		heroEffect: false,
		colors: {
			background: '#c8102e',
			backgroundAlt: '#a50d26',
			surface: '#b00e28',
			border: '#e46a7a',
			muted: '#ffd7dd',
			text: '#ffffff',
			primary: '#ffffff',
			primarySoft: '#ffe1e5',
			primaryDeep: '#f4b6bf',
			accent: '#ffffff',
			accentSoft: '#ffe1e5',
			accentDeep: '#f4b6bf',
			onPrimary: '#c8102e',
			onAccent: '#c8102e',
			shadow: '#5c0715',
		},
	},
	{
		id: 'doom',
		name: 'Doom',
		scheme: 'dark',
		// Colours taken from the DOOM PLAYPAL:
		// https://doomwiki.org/wiki/PLAYPAL
		colors: {
			background: '#1b1b1b',
			backgroundAlt: '#1f170b',
			surface: '#2f2f2f',
			border: '#4b4b4b',
			muted: '#9f9f9f',
			text: '#ffffff',
			primary: '#4b9f3f',
			primarySoft: '#77ff6f',
			primaryDeep: '#232b0f',
			accent: '#a33b3b',
			accentSoft: '#d37373',
			accentDeep: '#5f0707',
			onPrimary: '#ffffff',
			onAccent: '#ffffff',
			shadow: '#000000',
		},
	},
	{
		id: 'dracula',
		name: 'Dracula',
		scheme: 'dark',
		// Purple and pink glows read better here than the red molten backdrop.
		heroEffect: false,
		colors: {
			background: '#282a36',
			backgroundAlt: '#44475a',
			surface: '#44475a',
			border: '#6272a4',
			muted: '#6272a4',
			text: '#f8f8f2',
			primary: '#bd93f9',
			primarySoft: '#8be9fd',
			primaryDeep: '#8be9fd',
			accent: '#ff5555',
			accentSoft: '#ffb86c',
			accentDeep: '#ff79c6',
			onPrimary: '#282a36',
			onAccent: '#282a36',
			shadow: '#191a21',
		},
	},
	{
		id: 'mocha',
		name: 'Mocha',
		scheme: 'dark',
		// Catppuccin Mocha palette: https://catppuccin.com/palette/
		heroEffect: false,
		colors: {
			background: '#1e1e2e',
			backgroundAlt: '#181825',
			surface: '#313244',
			border: '#585b70',
			muted: '#a6adc8',
			text: '#cdd6f4',
			primary: '#cba6f7',
			primarySoft: '#b4befe',
			primaryDeep: '#89b4fa',
			accent: '#f38ba8',
			accentSoft: '#f5c2e7',
			accentDeep: '#eba0ac',
			onPrimary: '#1e1e2e',
			onAccent: '#1e1e2e',
			shadow: '#11111b',
		},
	},
]

export const defaultTheme = themes[0] as Theme

export const themeIds = themes.map((theme) => theme.id)

/** Theme id -> light/dark, used to set `data-scheme` before the first paint. */
export const themeSchemes = Object.fromEntries(
	themes.map((theme) => [theme.id, theme.scheme]),
) as Record<string, Theme['scheme']>

/** Theme id -> whether the dark WebGL hero backdrop is shown. */
export const themeHeroEffects = Object.fromEntries(
	themes.map((theme) => [theme.id, theme.heroEffect ?? true]),
) as Record<string, boolean>

const mix = (color: string, percent: number, other: string) =>
	`color-mix(in srgb, ${color} ${percent}%, ${other})`

/** Resolve the compact theme input into the `--theme-*` tokens the CSS uses. */
function resolveColors(theme: Theme): Record<string, string> {
	const colors = theme.colors
	const text = colors.text
	const background = colors.background
	const fallbackShadow = theme.scheme === 'light' ? text : '#000000'

	return {
		void: background,
		coal: colors.backgroundAlt ?? background,
		panel: colors.surface,
		steel: colors.border ?? mix(text, 20, background),
		ash: colors.muted ?? mix(text, 68, background),
		bone: text,
		primary: colors.primary,
		'primary-soft': colors.primarySoft ?? mix(colors.primary, 55, text),
		'primary-deep': colors.primaryDeep ?? mix(colors.primary, 65, '#000000'),
		accent: colors.accent,
		'accent-soft': colors.accentSoft ?? mix(colors.accent, 55, text),
		'accent-deep': colors.accentDeep ?? mix(colors.accent, 65, '#000000'),
		'on-primary': colors.onPrimary ?? '#f7f6f2',
		'on-accent': colors.onAccent ?? '#f7f6f2',
		shadow: colors.shadow ?? fallbackShadow,
	}
}

/** Build the global stylesheet that defines every theme on the document. */
export function themeCss(): string {
	const declarations = (theme: Theme) => {
		const tokens = Object.entries(resolveColors(theme))
			.map(([name, value]) => `--theme-${name}: ${value};`)
			.join('\n\t')

		return `${tokens}\n\tcolor-scheme: ${theme.scheme};`
	}

	return [
		`:root {\n\t${declarations(defaultTheme)}\n}`,
		...themes.map(
			(theme) =>
				`html[data-theme="${theme.id}"] {\n\t${declarations(theme)}\n}`,
		),
	].join('\n\n')
}
