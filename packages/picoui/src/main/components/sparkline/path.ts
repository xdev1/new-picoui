import type { SparklineCurve } from '../../index.js';

export { linePathOf, numbersOf };

// The drawing's size in its own units; the element stretches it to its box.
const SIZE = 100;

const round = (value: number) => Math.round(value * 100) / 100;

/** The numbers of an attribute's text, separated by spaces or commas; what is no number is left out. */
function numbersOf(text: string): readonly number[] {
  return text
    .split(/[\s,]+/)
    .filter((part) => part !== '')
    .map(Number)
    .filter(Number.isFinite);
}

type Point = readonly [x: number, y: number];

// The values as points of the drawing: at equal distances, the lowest at the bottom. Equal values
// (also a single one) are a level line in the middle.
function pointsOf(values: readonly number[]): Point[] {
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const heightOf = (value: number) => (range === 0 ? SIZE / 2 : SIZE - ((value - low) / range) * SIZE);

  return values.length === 1
    ? values.flatMap((value): Point[] => [[0, heightOf(value)], [SIZE, heightOf(value)]])
    : values.map((value, index): Point => [(index / (values.length - 1)) * SIZE, heightOf(value)]);
}

// The line's parts, each from a point to the next.
function partsOf(points: readonly Point[]): { from: Point; to: Point }[] {
  return points.slice(1).flatMap((to, index) => {
    const from = points[index];

    return from === undefined ? [] : [{ from, to }];
  });
}

// The slope at each point of a curve that never leaves the range of its two neighbors (a monotone
// cubic interpolation, Fritsch and Carlson's): no bump above a peak or below a low.
function slopesOf(points: readonly Point[]): number[] {
  const steps = partsOf(points).map(({ from, to }) => (to[1] - from[1]) / (to[0] - from[0]));

  return points.map((_, index) => {
    const before = steps[index - 1];
    const after = steps[index];

    if (before === undefined || after === undefined) {
      return before ?? after ?? 0;
    }

    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
}

/**
 * The line of the values as the data of an SVG path, in a drawing of 100 by 100, and the same
 * closed along the bottom (the area below it). `undefined` without values.
 */
function linePathOf(values: readonly number[], curve: SparklineCurve): { line: string; area: string } | undefined {
  const points = pointsOf(values);
  const [start] = points;

  if (start === undefined) {
    return undefined;
  }

  const slopes = curve === 'smooth' ? slopesOf(points) : [];

  const segments = partsOf(points).map(({ from, to }, index) => {
    const [x, y] = to;

    if (curve === 'step') {
      return `H${round(x)}V${round(y)}`;
    }

    if (curve === 'smooth') {
      const third = (x - from[0]) / 3;
      const startY = from[1] + (slopes[index] ?? 0) * third;
      const endY = y - (slopes[index + 1] ?? 0) * third;

      return `C${round(from[0] + third)} ${round(startY)} ${round(x - third)} ${round(endY)} ${round(x)} ${round(y)}`;
    }

    return `L${round(x)} ${round(y)}`;
  });

  const line = `M${round(start[0])} ${round(start[1])}${segments.join('')}`;

  return { line, area: `${line}V${SIZE}H0Z` };
}
