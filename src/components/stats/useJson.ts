'use client'

import { useCallback, useEffect, useState } from 'react'

export type Fetched<T> = {
	data: T | undefined
	loading: boolean
	error: string | undefined
}

/**
 * Fetches a JSON endpoint and exposes a loading/error state.
 *
 * Stats endpoints fail loudly (no API key, upstream 4xx, missing table), and the
 * existing components render zeros in that case, which looks like real data.
 * Sections use `error` to show a notice instead of pretending.
 */
export const useJson = <T,>(url: string): Fetched<T> => {
	const [state, setState] = useState<Fetched<T>>({
		data: undefined,
		loading: true,
		error: undefined,
	})

	const load = useCallback(async () => {
		try {
			const res = await fetch(url, {
				headers: { 'Content-Type': 'application/json' },
			})
			if (!res.ok) {
				setState({ data: undefined, loading: false, error: `HTTP ${res.status}` })
				return
			}
			const data = (await res.json()) as T
			setState({ data, loading: false, error: undefined })
		} catch (error) {
			setState({
				data: undefined,
				loading: false,
				error: String(error),
			})
		}
	}, [url])

	useEffect(() => {
		load()
	}, [load])

	return state
}

/** Human-readable reason for a failed stats section. */
export const unavailableMessage = (label: string) =>
	`${label} is not connected in this environment.`

export const unavailableHint =
	'Live data comes from API keys that are only set on the production server.'
