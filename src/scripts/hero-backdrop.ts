/**
 * Hero backdrop.
 *
 * A single raw WebGL shader for the molten accent surface behind the hero. It
 * deliberately avoids three.js so the homepage does not pay for the whole
 * library. If WebGL is unavailable the canvas removes itself and the CSS halo
 * behind the hero keeps the page looking right.
 */
import { reducedMotion } from './ready'

const VERTEX = `
attribute vec2 aPosition;
void main() {
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT = `
precision mediump float;

uniform float uTime;
uniform float uScroll;
uniform vec2 uResolution;
uniform vec2 uPointer;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float fbm(vec2 p) {
	float value = 0.0;
	float amplitude = 0.5;
	for (int i = 0; i < 3; i++) {
		value += amplitude * noise(p);
		p = p * 2.03 + 1.7;
		amplitude *= 0.5;
	}
	return value;
}

vec4 finish(vec3 color, vec2 uv) {
	// Keep the left side, where the headline sits, quiet.
	color *= mix(0.32, 1.0, smoothstep(0.02, 0.8, uv.x));
	// Fade to transparent at the edges so it melts into the page. Colour and
	// alpha stay separate: the compositor applies alpha once, which keeps the
	// colour full-strength in the middle.
	float edge = smoothstep(
		1.15,
		0.3,
		length((uv - vec2(0.66, 0.45)) * vec2(1.1, 1.0))
	);
	return vec4(max(color, 0.0), edge);
}

void main() {
	vec2 uv = gl_FragCoord.xy / uResolution.xy;
	vec2 p = uv;
	p.x *= uResolution.x / uResolution.y;
	p.y += uScroll * 0.16;

	float t = uTime * 0.035;
	vec2 q = vec2(
		fbm(p * 1.3 + t),
		fbm(p * 1.3 + vec2(5.2, 1.9) - t)
	);
	vec2 r = vec2(
		fbm(p * 2.4 + q * 2.0 + t * 0.7),
		fbm(p * 2.4 + q * 2.0 + vec2(3.7, 8.1) - t * 0.6)
	);
	float n = fbm(p * 1.8 + r * 2.2 + uPointer * 0.10);

	// Tight contour rings read as the ridges of a molten surface.
	float contour = 0.5 + 0.5 * sin(n * 24.0 + q.y * 5.0);
	float ridge = pow(contour, 4.0);
	float sheen = pow(max(sin(n * 8.0 + q.x * 3.0), 0.0), 12.0);

	vec3 dark = vec3(0.098, 0.106, 0.110);
	vec3 accent = vec3(0.780, 0.282, 0.282);
	vec3 accentSoft = vec3(0.890, 0.427, 0.427);
	vec3 hot = vec3(0.969, 0.965, 0.949);

	vec3 color = mix(dark, accent, ridge);
	color = mix(color, accentSoft, pow(ridge, 2.0) * 0.45);
	color = mix(color, hot, sheen * 0.40);
	color *= 0.92;

	gl_FragColor = finish(color, uv);
}
`

export interface HeroBackdrop {
	setScroll: (progress: number) => void
	destroy: () => void
}

let active: HeroBackdrop | null = null
let activeCanvas: HTMLCanvasElement | null = null

export const initHeroBackdrop = (): HeroBackdrop | null => {
	const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-fx]')
	if (!canvas) return null
	if (active && activeCanvas === canvas) return active
	active?.destroy()

	const gl = canvas.getContext('webgl', {
		alpha: true,
		antialias: false,
		premultipliedAlpha: false,
		powerPreference: 'low-power',
	})
	if (!gl) {
		canvas.remove()
		return null
	}

	const compile = (type: number, source: string) => {
		const shader = gl.createShader(type)
		if (!shader) return null
		gl.shaderSource(shader, source)
		gl.compileShader(shader)
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			console.warn('[hero] shader failed', gl.getShaderInfoLog(shader))
			gl.deleteShader(shader)
			return null
		}
		return shader
	}

	const vertex = compile(gl.VERTEX_SHADER, VERTEX)
	const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT)
	const program = gl.createProgram()
	if (!vertex || !fragment || !program) return null

	gl.attachShader(program, vertex)
	gl.attachShader(program, fragment)
	gl.linkProgram(program)

	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		console.warn('[hero] program failed', gl.getProgramInfoLog(program))
		return null
	}

	// biome-ignore lint/correctness/useHookAtTopLevel: gl.useProgram is WebGL, not a React hook.
	gl.useProgram(program)

	const buffer = gl.createBuffer()
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	)

	const position = gl.getAttribLocation(program, 'aPosition')
	gl.enableVertexAttribArray(position)
	gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

	const timeLocation = gl.getUniformLocation(program, 'uTime')
	const scrollLocation = gl.getUniformLocation(program, 'uScroll')
	const resolutionLocation = gl.getUniformLocation(program, 'uResolution')
	const pointerLocation = gl.getUniformLocation(program, 'uPointer')

	gl.clearColor(0, 0, 0, 0)
	gl.enable(gl.BLEND)
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

	let width = 1
	let height = 1

	const resize = () => {
		const rect = canvas.getBoundingClientRect()
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
		const scale = rect.width < 768 ? 0.5 : 0.72
		const nextWidth = Math.max(1, Math.floor(rect.width * dpr * scale))
		const nextHeight = Math.max(1, Math.floor(rect.height * dpr * scale))
		if (nextWidth === width && nextHeight === height) return

		width = nextWidth
		height = nextHeight
		canvas.width = width
		canvas.height = height
		gl.viewport(0, 0, width, height)
		gl.uniform2f(resolutionLocation, width, height)
	}

	const observer = new ResizeObserver(resize)
	observer.observe(canvas)
	resize()

	const hero =
		canvas.closest<HTMLElement>('[data-hero]') ?? canvas.parentElement
	let targetX = 0
	let targetY = 0

	const onPointer = (event: PointerEvent) => {
		if (!hero) return
		const rect = hero.getBoundingClientRect()
		targetX = (event.clientX - rect.left) / rect.width - 0.5
		targetY = (event.clientY - rect.top) / rect.height - 0.5
	}

	hero?.addEventListener('pointermove', onPointer, { passive: true })

	const still = reducedMotion()
	let time = still ? 1.5 : 0
	let pointerX = 0
	let pointerY = 0
	let scrollProgress = 0
	let frame = 0
	let visible = true
	let last = performance.now()
	let destroyed = false

	const draw = (now = last) => {
		if (destroyed) return

		const delta = Math.min((now - last) / 1000, 0.05)
		last = now
		if (!still) time += delta

		pointerX += (targetX - pointerX) * 0.04
		pointerY += (targetY - pointerY) * 0.04

		gl.uniform1f(timeLocation, time)
		gl.uniform1f(scrollLocation, scrollProgress)
		gl.uniform2f(resolutionLocation, width, height)
		gl.uniform2f(pointerLocation, pointerX, pointerY)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}

	const render = (now: number) => {
		frame = 0
		draw(now)
		if (!still && visible && !document.hidden) {
			frame = requestAnimationFrame(render)
		}
	}

	const start = () => {
		if (frame || still) return
		last = performance.now()
		frame = requestAnimationFrame(render)
	}

	const stop = () => {
		if (!frame) return
		cancelAnimationFrame(frame)
		frame = 0
	}

	const intersection = new IntersectionObserver(
		([entry]) => {
			visible = entry?.isIntersecting ?? false
			if (visible) start()
			else stop()
		},
		{ threshold: 0 },
	)
	intersection.observe(canvas)

	const onVisibility = () => {
		if (document.hidden) stop()
		else if (visible) start()
	}
	document.addEventListener('visibilitychange', onVisibility)

	let controller: HeroBackdrop

	const setScroll = (progress: number) => {
		scrollProgress = Math.min(Math.max(progress, 0), 1)
		if (!frame) draw()
	}

	const destroy = () => {
		destroyed = true
		stop()
		observer.disconnect()
		intersection.disconnect()
		document.removeEventListener('visibilitychange', onVisibility)
		hero?.removeEventListener('pointermove', onPointer)
		if (active === controller) {
			active = null
			activeCanvas = null
		}
	}

	controller = { setScroll, destroy }
	active = controller
	activeCanvas = canvas

	// First frame, then fade the canvas in so it never pops.
	draw()
	canvas.dataset.ready = 'true'

	if (!still) start()

	return controller
}
