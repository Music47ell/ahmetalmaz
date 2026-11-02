'use client'

import { useEffect, useState } from 'react'
import { Card, Section } from '../ui'
import CodeStatsStats from './CodeStatsStats'
import TopLanguages from './TopLanguages'

const CodingStats = () => {
	const [stats, setStats] = useState<{
		level: number
		total_xp: number
		new_xp: number
		previous_xp: number
	}>({
		level: 0,
		total_xp: 0,
		new_xp: 0,
		previous_xp: 0,
	})

	const [topLanguages, setTopLanguages] = useState<
		{
			name: string
			color: string
			percent: number
			xps: number
			level: number
		}[]
	>([])
	const [error, setError] = useState<string>()

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [statsRes, topLanguagesRes] = await Promise.all([
					fetch('/api/codestats/stats'),
					fetch('/api/codestats/top-languages'),
				])

				if (statsRes.ok) {
					setStats(await statsRes.json())
					setError(undefined)
				} else {
					setError(`CodeStats responded with ${statsRes.status}`)
				}

				if (topLanguagesRes.ok) {
					const data = await topLanguagesRes.json()
					setTopLanguages(data)
				} else {
					console.error('Failed to fetch top languages')
				}
			} catch (err) {
				setError(String(err))
			}
		}

		fetchData()
	}, [])

	return (
		<Section
			title="Coding"
			error={error}
			action={
				<span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase">
					CodeStats
				</span>
			}
		>
			<CodeStatsStats codestatsData={stats} />
			<Card>
				<div className="border-b border-line px-5 py-3.5">
					<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
						Top languages
					</h2>
				</div>
				<TopLanguages topLanguages={topLanguages} />
			</Card>
		</Section>
	)
}

export default CodingStats
