import React, { useEffect, useRef } from 'react';
import {
  Chart, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Filler,
} from 'chart.js';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Filler);

const axis = '#a4b3c9';
const grid = '#26354b';

export default function HistoryChart({ readings, endpoint }) {
  const canvas = useRef(null);
  const chart = useRef(null);

  useEffect(() => {
    chart.current = new Chart(canvas.current, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          data: [],
          borderColor: '#62b8ff',
          backgroundColor: 'rgba(98, 184, 255, 0.12)',
          pointBackgroundColor: '#a2d8ff',
          pointRadius: 3,
          pointHoverRadius: 6,
          borderWidth: 2,
          fill: true,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { intersect: false, mode: 'nearest', axis: 'x' },
        plugins: {
          tooltip: {
            callbacks: {
              title: ([point]) => new Date(point.raw.checkedAt).toLocaleString(),
              label: ({ raw }) => `${raw.y.toFixed(1)} ms · ${raw.status}`,
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Check time (local)', color: axis },
            ticks: { color: axis, maxRotation: 0, maxTicksLimit: 6 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Elapsed time (ms)', color: axis },
            ticks: { color: axis, maxTicksLimit: 5 },
            grid: { color: grid },
          },
        },
      },
    });
    return () => chart.current.destroy();
  }, []);

  useEffect(() => {
    const data = readings.slice(-20).map(({ elapsedMs, checkedAt, status }, index) => ({
      x: index,
      y: elapsedMs,
      checkedAt,
      status,
    }));
    chart.current.data.labels = data.map(({ checkedAt }) => new Date(checkedAt).toLocaleTimeString());
    chart.current.data.datasets[0].data = data;
    chart.current.update();
  }, [readings]);

  return <canvas ref={canvas} role="img" aria-label={`Response times for ${endpoint}`} />;
}
