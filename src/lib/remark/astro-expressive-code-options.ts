import type { AstroExpressiveCodeOptions } from 'astro-expressive-code'

export default function astroExpressiveCodeOptions(): AstroExpressiveCodeOptions {
	return {
		// Dracula: near-black frame with red and bone-white tokens, which is
		// exactly the metal palette. Everything else is themed in tailwind.css.
		themes: ['dracula'],
		useThemedScrollbars: false,
		styleOverrides: {
			borderRadius: '0',
			borderColor: '#26262b',
			codeFontFamily:
				"'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
			codeFontSize: '0.85rem',
			uiFontFamily:
				"'Inter Variable', Inter, ui-sans-serif, system-ui, sans-serif",
			frames: {
				frameBoxShadowCssValue: 'none',
			},
			textMarkers: {
				markHue: '16',
				borderOpacity: '100%',
			},
		},
	}
}
