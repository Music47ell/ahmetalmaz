import {
	ExpressiveCodeTheme,
	type AstroExpressiveCodeOptions,
} from 'astro-expressive-code'

const paletteTheme = ExpressiveCodeTheme.fromJSONString(
	JSON.stringify({
		name: 'ahmet-palette',
		type: 'dark',
		colors: {
			'editor.background': '#191b1d',
			'editor.foreground': '#f7f6f2',
			'editorLineNumber.foreground': '#66696a',
			'editorLineNumber.activeForeground': '#c6c5c2',
			'editor.selectionBackground': '#165c4855',
			'editor.selectionHighlightBackground': '#165c4833',
			'editor.wordHighlightBackground': '#c7484833',
			'editorCursor.foreground': '#c74848',
			'editorIndentGuide.background': '#3a3e3f',
			'editorIndentGuide.activeBackground': '#5d8e80',
			'terminal.background': '#191b1d',
			'terminal.foreground': '#f7f6f2',
		},
		tokenColors: [
			{
				scope: ['comment', 'punctuation.definition.comment'],
				settings: { foreground: '#afadaa', fontStyle: 'italic' },
			},
			{
				scope: ['keyword', 'storage', 'storage.type', 'keyword.control'],
				settings: { foreground: '#e36d6d' },
			},
			{
				scope: [
					'string',
					'string.quoted',
					'constant.other.symbol',
					'markup.inline.raw',
				],
				settings: { foreground: '#5d8e80' },
			},
			{
				scope: [
					'constant.numeric',
					'constant.language',
					'support.constant',
					'constant.character.escape',
				],
				settings: { foreground: '#dc4949' },
			},
			{
				scope: [
					'entity.name.function',
					'support.function',
					'meta.function-call',
					'entity.name.method',
				],
				settings: { foreground: '#f7f6f2' },
			},
			{
				scope: [
					'entity.name.type',
					'support.type',
					'support.class',
					'entity.name.class',
				],
				settings: { foreground: '#5d8e80' },
			},
			{
				scope: [
					'variable',
					'variable.other',
					'meta.object-literal.key',
					'support.variable',
				],
				settings: { foreground: '#e3dfdb' },
			},
			{
				scope: ['punctuation', 'meta.brace', 'keyword.operator'],
				settings: { foreground: '#c6c5c2' },
			},
			{
				scope: ['entity.name.tag', 'entity.other.attribute-name'],
				settings: { foreground: '#e36d6d' },
			},
			{
				scope: ['markup.heading', 'markup.bold'],
				settings: { foreground: '#f7f6f2', fontStyle: 'bold' },
			},
			{
				scope: ['markup.italic'],
				settings: { foreground: '#e3dfdb', fontStyle: 'italic' },
			},
			{
				scope: ['markup.underline.link', 'string.other.link'],
				settings: { foreground: '#5d8e80' },
			},
			{
				scope: ['invalid', 'invalid.illegal'],
				settings: { foreground: '#f7f6f2', background: '#9a3333' },
			},
		],
	}),
)

export default function astroExpressiveCodeOptions(): AstroExpressiveCodeOptions {
	return {
		// A custom theme built from the cream, charcoal, green and red palette.
		// Everything else is themed in tailwind.css.
		themes: [paletteTheme],
		useThemedScrollbars: false,
		styleOverrides: {
			borderRadius: '0',
			borderColor: '#3a3e3f',
			codeFontFamily:
				"'Iosevka', ui-monospace, 'SFMono-Regular', Menlo, monospace",
			codeFontSize: '0.85rem',
			uiFontFamily:
				"'Iosevka', ui-monospace, 'SFMono-Regular', Menlo, monospace",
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
