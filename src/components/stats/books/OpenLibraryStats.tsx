import type React from 'react'
import OverviewItem from '../Overview'

type OpenLibraryStatsProps = {
	stats: {
		totalBooks: number
		uniqueAuthors: number
		lastReadAt: string | null
	}
}

// `logged_date` comes from Open Library as `2026/11/01, 17:49:13`.
const formatLastRead = (value: string | null) => {
	if (!value) return '—'
	const match = value.match(/^(\d{4})\/(\d{2})\/(\d{2})/)
	return match ? `${match[1]}-${match[2]}-${match[3]}` : '—'
}

const OpenLibraryStats: React.FC<OpenLibraryStatsProps> = ({ stats }) => {
	return (
		<div className="grid gap-3 md:grid-cols-2">
			<OverviewItem label="Books Read" value={stats.totalBooks} />
			<OverviewItem label="Unique Authors" value={stats.uniqueAuthors} />
			<OverviewItem label="Last Logged" value={formatLastRead(stats.lastReadAt)} />
		</div>
	)
}

export default OpenLibraryStats
