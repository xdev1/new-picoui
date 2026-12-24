import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import { picouiTheme } from 'pico-chartjs';

// What the app's charts need of Chart.js (only that is in the bundle), in picoui's theme. Imported by each chart.
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, picouiTheme);
