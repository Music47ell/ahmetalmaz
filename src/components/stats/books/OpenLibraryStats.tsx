import type React from 'react'
import OverviewItem from '../Overview'

type OpenLibraryStatsProps = {
	stats: {
		totalBooks: number
		uniqueAuthors: number
	}
}

const OpenLibraryStats: React.FC<OpenLibraryStatsProps> = ({ stats }) => {
	return (
		<div className="grid gap-3 md:grid-cols-2">
			<OverviewItem label="Books Read" value={stats.totalBooks} />
			<OverviewItem label="Unique Authors" value={stats.uniqueAuthors} />
		</div>
	)
}

export default OpenLibraryStats
