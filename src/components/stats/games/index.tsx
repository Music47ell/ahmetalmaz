'use client'

import { useEffect, useState } from 'react'
import { Card, Section } from '../ui'
import RecentGames from './RecentGames'
import SteamAchievements from './SteamAchievements'
import SteamLevel from './SteamLevel'
import SteamProfile from './SteamProfile'
import SteamStats from './SteamStats'
import TopGames from './TopGames'

const GamesStats = () => {
	const [profile, setProfile] = useState<{
		steamId: string
		username: string
		profileUrl: string
		avatarFull: string | null
		createdAt: string
		accountAgeYears: number
	}>({
		steamId: '',
		username: '',
		profileUrl: '',
		avatarFull: null,
		createdAt: '',
		accountAgeYears: 0,
	})
	const [steamStats, setSteamStats] = useState<{
		totalGames: number
		totalPlaytime: number
		totalHours: number
		totalDays: number
	}>({
		totalGames: 0,
		totalPlaytime: 0,
		totalHours: 0,
		totalDays: 0,
	})
	const [recentGames, setRecentGames] = useState<
		{
			appid: number
			name: string
			hours2weeks: number
			header: string | null
			storeUrl: string
		}[]
	>([])
	const [topGames, setTopGames] = useState<
		{
			appid: number
			name: string
			hours: number
			header: string | null
			storeUrl: string
		}[]
	>([])
	const [level, setLevel] = useState<{
		level: number
		xp: number
		xpNeededToLevelUp: number
		badgeCount: number
		badges: {
			badgeId: number
			level: number
			xp: number
			name: string | null
			description: string | null
			icon: string | null
			completionTime: string
		}[]
	}>({
		level: 0,
		xp: 0,
		xpNeededToLevelUp: 0,
		badgeCount: 0,
		badges: [],
	})
	const [achievements, setAchievements] = useState<{
		totalAvailable: number
		totalEarned: number
		percent: number
		rarest: {
			appid: number
			gameName: string
			name: string
			description: string | null
			icon: string
			percent: number
			unlockTime: string
			storeUrl: string
		}[]
	}>({
		totalAvailable: 0,
		totalEarned: 0,
		percent: 0,
		rarest: [],
	})
	const [error, setError] = useState<string>()

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [
					steamProfileRes,
					steamStatsRes,
					steamRecentRes,
					steamLevelRes,
					steamAchievementsRes,
				] = await Promise.all([
					fetch('/api/steam/profile'),
					fetch('/api/steam/stats'),
					fetch('/api/steam/recently-played'),
					fetch('/api/steam/level'),
					fetch('/api/steam/achievements-summary'),
				])

				if (
					steamProfileRes.ok &&
					steamStatsRes.ok &&
					steamRecentRes.ok &&
					steamLevelRes.ok &&
					steamAchievementsRes.ok
				) {
					const steamProfileData = await steamProfileRes.json()
					const steamStatsData = await steamStatsRes.json()
					const steamRecentData = await steamRecentRes.json()
					const steamLevelData = await steamLevelRes.json()
					const steamAchievementsData = await steamAchievementsRes.json()

					setProfile(steamProfileData)
					setSteamStats(steamStatsData)
					setRecentGames(steamRecentData.games)
					setTopGames(steamStatsData.mostPlayed)
					setLevel(steamLevelData)
					setAchievements(steamAchievementsData)
					setError(undefined)
				} else {
					setError(`Steam responded with ${steamStatsRes.status}`)
				}
			} catch (err) {
				setError(String(err))
			}
		}

		fetchData()
	}, [])

	return (
		<Section
			title="Games"
			error={error}
			action={
				<span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase">
					Steam
				</span>
			}
		>
			<SteamProfile profile={profile} />
			<SteamStats
				stats={steamStats}
				level={level}
				achievements={achievements}
			/>
			{[
				{
					title: 'Recently played',
					children: <RecentGames games={recentGames} />,
				},
				{ title: 'Most played', children: <TopGames games={topGames} /> },
				{
					title: 'Level & badges',
					children: <SteamLevel level={level} />,
				},
				{
					title: 'Achievements',
					children: <SteamAchievements achievements={achievements} />,
				},
			].map((section) => (
				<Card key={section.title}>
					<div className="border-b border-line px-5 py-3.5">
						<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
							{section.title}
						</h2>
					</div>
					{section.children}
				</Card>
			))}
		</Section>
	)
}

export default GamesStats
