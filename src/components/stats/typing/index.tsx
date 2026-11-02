'use client'

import { useEffect, useState } from 'react'
import { Section } from '../ui'
import MonkeyStatsStats from './MonkeyStatsStats'
import MonkeyTypeTestResults from './MonkeyTypeTestResults'

interface MonkeyTypeStats {
	bestRecord: {
		wpm: number
		accuracy: number
		rawWpm: number
		consistency: number
		timestamp: number
	}
	totalTests: number
	totalTimeTyping: number // in seconds
	totalWords: number
	recentResults: {
		wpm: number
		accuracy: number
		consistency: number
		timestamp: number
	}[]
	accountAge: number // in milliseconds
}

interface TestResult {
	wpm: number
	accuracy: number
	rawWpm: number
	consistency: number
	timestamp: number
}

const MonkeyTypeStats = () => {
	const [stats, setStats] = useState<MonkeyTypeStats>({
		bestRecord: {
			wpm: 0,
			accuracy: 0,
			rawWpm: 0,
			consistency: 0,
			timestamp: 0,
		},
		totalTests: 0,
		totalTimeTyping: 0,
		totalWords: 0,
		recentResults: [],
		accountAge: 0,
	})

	const [testResults, setTestResults] = useState<TestResult[]>([])
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const fetchData = async () => {
			try {
				const res = await fetch('/api/monkeytype/stats')

				if (res.ok) {
					const data = await res.json()
					setStats(data)
					setTestResults(data.recentResults ?? [])
					setError(null)
				} else {
					setError('Failed to fetch MonkeyType stats')
					console.error('Failed to fetch MonkeyType stats:', res.status)
				}
			} catch (error) {
				const errorMessage =
					error instanceof Error ? error.message : 'Unknown error'
				setError(errorMessage)
				console.error('Error fetching MonkeyType stats:', error)
			}
		}

		fetchData()
	}, [])

	return (
		<Section
			title="Typing"
			error={error}
			action={
				<span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase">
					MonkeyType
				</span>
			}
		>
			<MonkeyStatsStats stats={stats} />
			<MonkeyTypeTestResults title="Last 10 results" results={testResults} />
		</Section>
	)
}

export default MonkeyTypeStats
