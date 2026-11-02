import type { AstroExpressiveCodeOptions } from 'astro-expressive-code'

export default function astroExpressiveCodeOptions(): AstroExpressiveCodeOptions {
	return {
		// A light, low-saturation theme so code blocks sit on the paper
		// background instead of punching a dark hole in it.
		themes: ['github-light'],
		useThemedScrollbars: false,
		styleOverrides: {
			borderRadius: '8px',
			borderColor: '#ded6c9',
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
