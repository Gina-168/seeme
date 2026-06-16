import type SeeMePlugin from '../main';
import { HabitManager } from '../modules/habit/manager';
import { HabitDefinition, HabitRecord } from '../types';
import { handleHabitDayClick } from '../utils/habitCellClick';
import { formatDateKey } from '../utils/date';
import { getMonthCalendarSlots } from '../utils/habitMonth';
import { isHabitRecordDone } from '../utils/habitWeek';

interface HabitMonthGridProps {
	plugin: SeeMePlugin;
	habits: HabitDefinition[];
	records: HabitRecord[];
	manager: HabitManager;
	viewMonth: Date;
	onRecordsChange: () => Promise<void>;
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'] as const;
const WEEKDAY_ARIA = [
	'星期日',
	'星期一',
	'星期二',
	'星期三',
	'星期四',
	'星期五',
	'星期六',
] as const;

function getRecord(
	records: HabitRecord[],
	habitName: string,
	date: string
): HabitRecord | undefined {
	return records.find((r) => r.habitName === habitName && r.date === date);
}

function chunkWeekRows(slots: (Date | null)[]): (Date | null)[][] {
	const rows: (Date | null)[][] = [];
	for (let i = 0; i < slots.length; i += 7) {
		rows.push(slots.slice(i, i + 7));
	}
	return rows;
}

function HabitMonthColumn({
	plugin,
	habit,
	records,
	month,
	todayKey,
	manager,
	onRecordsChange,
}: {
	plugin: SeeMePlugin;
	habit: HabitDefinition;
	records: HabitRecord[];
	month: Date;
	todayKey: string;
	manager: HabitManager;
	onRecordsChange: () => Promise<void>;
}) {
	const slots = getMonthCalendarSlots(month);
	const rows = chunkWeekRows(slots);
	const monthLabel = `${month.getMonth() + 1}月 ${month.getFullYear()}`;

	return (
		<div className="htt-month-habit-col">
			<div className="htt-month-habit-name">{habit.name}</div>
			<table
				className="htt-month-table"
				role="grid"
				aria-label={`${habit.name} ${monthLabel}`}
			>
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
								aria-label={WEEKDAY_ARIA[index]}
							>
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((week, rowIndex) => (
						<tr key={`${habit.name}-row-${rowIndex}`}>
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
								const record = getRecord(records, habit.name, dateKey);
								const done = isHabitRecordDone(record?.value);
								const isToday = dateKey === todayKey;

								const activateDay = () => {
									void handleHabitDayClick(
										plugin.app,
										manager,
										habit,
										dateKey,
										record?.value,
										onRecordsChange
									);
								};

								return (
									<td
										key={`${habit.name}-${dateKey}`}
										className={[
											'htt-month-day-cell',
											isToday ? 'is-today' : '',
											done ? 'is-done' : '',
										]
											.filter(Boolean)
											.join(' ')}
										role="gridcell"
										tabIndex={0}
										onClick={activateDay}
										onKeyDown={(e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												activateDay();
											}
										}}
										aria-label={`${habit.name} ${dateKey}${done ? ' 已打卡' : ''}`}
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

export function HabitMonthGrid({
	plugin,
	habits,
	records,
	manager,
	viewMonth,
	onRecordsChange,
}: HabitMonthGridProps) {
	const today = formatDateKey(new Date());

	if (habits.length === 0) {
		return <div className="htt-empty-inline">请先在设置中添加习惯</div>;
	}

	return (
		<div className="htt-month-view">
			<div className="htt-month-habits-row">
				{habits.map((habit) => (
					<HabitMonthColumn
						key={habit.name}
						plugin={plugin}
						habit={habit}
						records={records}
						month={viewMonth}
						todayKey={today}
						manager={manager}
						onRecordsChange={onRecordsChange}
					/>
				))}
			</div>
		</div>
	);
}
