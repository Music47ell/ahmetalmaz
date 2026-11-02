import type React from 'react'
import GameCard, { type Game } from './GameCard'

interface RecentGame extends Omit<Game, 'hours'> {
	hours2weeks: number
}

interface RecentGamesProps {
	games: RecentGame[]
}

const RecentGames: React.FC<RecentGamesProps> = ({ games }) => {
	if (!games.length) {
		return (
			<p className="px-5 py-6 text-sm text-ink-mute">
				No recent games recorded yet.
			</p>
		)
	}

	return (
		<div className="grid gap-3 py-2 md:grid-cols-2">
			{games.map((game) => (
				<GameCard
					key={`${game.appid}-${game.name}`}
					game={{ ...game, hours: game.hours2weeks }}
					playtimeLabel={`${game.hours2weeks} hrs / 2wks`}
				/>
			))}
		</div>
	)
}

export default RecentGames
