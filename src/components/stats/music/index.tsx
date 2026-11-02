'use client'

import { useEffect, useState } from 'react'
import { Card, Section } from '../ui'
import ListenbrainzStats from './ListenBrainzStats'
import RecentTracks from './RecentTracks'

const MusicStats = () => {
	const [listenBrainzStats, setListenBrainzStats] = useState<{
		accountAge: number
		artistsCount: number
		tracksCount: number
		listensCount: number
		albumsCount: number
	}>({
		accountAge: 0,
		artistsCount: 0,
		tracksCount: 0,
		listensCount: 0,
		albumsCount: 0,
	})

	const [recentTracks, setRecentTracks] = useState<
		{
			artist: string
			image?: string
			title: string
			preview?: string
			love: boolean
			lastfmPlaycount?: number
		}[]
	>([])
	const [error, setError] = useState<string>()

	useEffect(() => {
		const fetchData = async () => {
			try {
				const [statsRes, recentTracksRes] = await Promise.all([
					fetch('/api/listenbrainz/stats'),
					fetch('/api/listenbrainz/recent-tracks'),
				])

				if (statsRes.ok) {
					setListenBrainzStats(await statsRes.json())
					setError(undefined)
				} else {
					setError(`ListenBrainz responded with ${statsRes.status}`)
				}

				if (recentTracksRes.ok) {
					setRecentTracks(await recentTracksRes.json())
				}
			} catch (err) {
				setError(String(err))
			}
		}

		fetchData()
	}, [])

	return (
		<Section
			title="Music"
			error={error}
			action={
				<span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink-mute uppercase">
					ListenBrainz · Last.fm · Deezer
				</span>
			}
		>
			<ListenbrainzStats listenbrainzStats={listenBrainzStats} />

			<Card>
				<div className="border-b border-line px-5 py-3.5">
					<h2 className="font-mono text-[0.6875rem] tracking-[0.14em] text-ink-mute uppercase">
						Recent tracks
					</h2>
				</div>
				<RecentTracks tracks={recentTracks} />
			</Card>
		</Section>
	)
}

export default MusicStats
