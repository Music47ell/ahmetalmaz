import type React from 'react'

interface OverviewItemProps {
	label: string
	value?: number | undefined
}

const formatNumberWithCommas = (num?: number | null): string => {
	if (num === undefined || num === null || Number.isNaN(num)) {
		return '—'
	}
	return num.toLocaleString('en')
}

const OverviewItem: React.FC<OverviewItemProps> = ({ label, value }) => {
	return (
		<div className="flex flex-col justify-between gap-6 rounded-none border border-steel bg-panel p-5">
			<span className="font-mono text-[0.625rem] tracking-[0.14em] text-ash uppercase">
				{label}
			</span>
			<span className="font-display text-4xl leading-none text-bone">
				{value === undefined ? '—' : formatNumberWithCommas(value)}
			</span>
		</div>
	)
}

export default OverviewItem
