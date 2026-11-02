import type React from 'react'
import GameCard, { type Game } from './GameCard'

interface TopGamesProps {
	games: Game[]
}

const TopGames: React.FC<TopGamesProps> = ({ games }) => {
	if (!games.length) {
		return (
			<p className="px-5 py-6 text-sm text-ink-mute">No games recorded yet.</p>
		)
	}

	return (
		<div className="grid gap-3 py-2 md:grid-cols-2">
			{games.map((game) => (
				<GameCard
					key={`${game.appid}-${game.name}`}
					game={game}
					playtimeLabel={`${game.hours} hrs`}
				/>
			))}
		</div>
	)
}

export default TopGames
