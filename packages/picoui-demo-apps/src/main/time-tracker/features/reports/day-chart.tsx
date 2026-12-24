import '../../shared/charts.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { cssColor } from 'pico-chartjs';
import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';

import type { Project, TimeEntry } from '../../domain/time.js';
import { timeByProject, totalOf } from '../../domain/time.js';
import { dateText, dayText, durationText, weekdayText } from '../../shared/format.js';
import { ProjectName } from '../../shared/project-name.js';

export { DayChart };

type DayChartProps = {
  days: readonly string[];
  entries: readonly TimeEntry[];
  /** In the order of their parts in a column, from the bottom up. */
  projects: readonly Project[];
};

const DAYS_PER_WEEK = 7;

// The hours of each day as a column, a part per project; its numbers in a tooltip, and for assistive tech its name.
function DayChart({ days, entries, projects }: DayChartProps) {
  const shown = timeByProject(entries, projects).map(({ project }) => project);
  const { data, options, text } = useMemo(() => chartOf(days, entries, projects), [days, entries, projects]);

  return (
    <figure className="time-tracker__chart">
      <figcaption className="time-tracker__legend">
        {shown.map((project) => <ProjectName key={project.id} project={project} />)}
      </figcaption>
      <div className="time-tracker__plot">
        <Bar data={data} options={options} aria-label={text} />
      </div>
    </figure>
  );
}

function chartOf(days: readonly string[], entries: readonly TimeEntry[], projects: readonly Project[]) {
  const minutesOf = (day: string, project?: Project) =>
    totalOf(entries.filter((entry) => entry.day === day && (project === undefined || entry.project === project.id)));

  // More than a week: a date per week, and no totals below the columns.
  const isWeek = days.length <= DAYS_PER_WEEK;

  const labelOf = (day: string, index: number) => {
    if (!isWeek) {
      return index % DAYS_PER_WEEK === 0 ? dateText(day) : '';
    }

    const total = minutesOf(day);

    return [`${weekdayText(day)} ${Number(day.slice(-2))}`, total === 0 ? '' : durationText(total)];
  };

  const data: ChartData<'bar'> = {
    labels: [...days],
    datasets: timeByProject(entries, projects).map(({ project }) => ({
      label: project.name,
      data: days.map((day) => minutesOf(day, project) / 60),
      backgroundColor: cssColor(project.color),
      // A gap between the parts.
      borderColor: cssColor('var(--ui-background-color)'),
      borderWidth: { top: 2 },
      borderRadius: { topLeft: 4, topRight: 4 },
      maxBarThickness: 24,
    })),
  };

  const options: ChartOptions<'bar'> = {
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { autoSkip: false, maxRotation: 0, callback: (_value, index) => labelOf(days[index]!, index) },
      },
      y: { stacked: true, border: { display: false }, ticks: { stepSize: 2, callback: (hours) => `${hours} h` } },
    },
    plugins: {
      // The app's own, above the chart.
      legend: { display: false },
      tooltip: {
        filter: ({ parsed }) => parsed.y !== 0,
        callbacks: {
          title: ([item]) => {
            const day = item === undefined ? undefined : days[item.dataIndex];

            return day === undefined ? '' : `${dayText(day)}: ${durationText(minutesOf(day))}`;
          },
          label: ({ dataset, parsed }) => ` ${dataset.label}: ${durationText(Math.round((parsed.y ?? 0) * 60))}`,
        },
      },
    },
  };

  const text = ['Hours per day', ...days.map((day) => `${dayText(day)}: ${durationText(minutesOf(day))}`)].join('. ');

  return { data, options, text };
}
