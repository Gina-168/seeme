import { formatDateKey } from '../utils/date';
import { getMonthCalendarSlots } from '../utils/habitMonth';

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'] as const;

function chunkWeekRows(slots: (Date | null)[]): (Date | null)[][] {
	const rows: (Date | null)[][] = [];
	for (let i = 0; i < slots.length; i += 7) {
		rows.push(slots.slice(i, i + 7));
	}
	return rows;
}

interface MonthCalendarGridProps {
	month: Date;
	selectedDate: string;
	todayKey: string;
	onSelect: (dateKey: string) => void;
}

export function MonthCalendarGrid({
	month,
	selectedDate,
	todayKey,
	onSelect,
}: MonthCalendarGridProps) {
	const slots = getMonthCalendarSlots(month);
	const rows = chunkWeekRows(slots);
	const monthLabel = `${month.getMonth() + 1}月 ${month.getFullYear()}`;

	return (
		<div className="htt-month-view htt-month-view--picker">
			<table className="htt-month-table" role="grid" aria-label={`选择日期 ${monthLabel}`}>
				<thead aria-hidden="true">
					<tr>
						{WEEKDAY_LABELS.map((label, index) => (
							<th
								key={label}
								className={[
									'htt-month-weekday',
									index === 0 || index === 6 ? 'is-weekend' : '',
								]
									.filter(Boolean)
									.join(' ')}
								scope="col"
							>
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((week, rowIndex) => (
						<tr key={`picker-row-${rowIndex}`}>
							{week.map((day, colIndex) => {
								if (!day) {
									return (
										<td
											key={`empty-${rowIndex}-${colIndex}`}
											className="htt-month-day-empty"
											aria-hidden
										/>
									);
								}

								const dateKey = formatDateKey(day);
								const isSelected = dateKey === selectedDate;
								const isToday = dateKey === todayKey;

								return (
									<td
										key={dateKey}
										className={[
											'htt-month-day-cell',
											isToday ? 'is-today' : '',
											isSelected ? 'is-selected' : '',
										]
											.filter(Boolean)
											.join(' ')}
										role="gridcell"
										tabIndex={0}
										onClick={() => onSelect(dateKey)}
										onKeyDown={(e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												onSelect(dateKey);
											}
										}}
										aria-label={dateKey}
										aria-selected={isSelected}
									>
										<span className="htt-month-day-mark">{day.getDate()}</span>
									</td>
								);
							})}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
