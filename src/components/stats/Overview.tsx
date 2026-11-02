import type React from 'react'

interface OverviewItemProps {
	label: string
	value?: number
}

const formatNumberWithCommas = (num?: number | null): string => {
	if (num === undefined || num === null || Number.isNaN(num)) {
		return '—'
	}
	return num.toLocaleString('en')
}

const OverviewItem: React.FC<OverviewItemProps> = ({ label, value }) => {
	return (
		<div className="flex flex-col justify-between gap-6 rounded-lg border border-line bg-card p-5">
			<span className="font-mono text-[0.625rem] tracking-[0.14em] text-ink-mute uppercase">
				{label}
			</span>
			<span className="font-display text-4xl leading-none text-ink">
				{value === undefined ? '—' : formatNumberWithCommas(value)}
			</span>
		</div>
	)
}

export default OverviewItem
