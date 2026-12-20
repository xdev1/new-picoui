import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type {
  CenterElement,
  ClusterElement,
  ColumnElement,
  ColumnsElement,
  FlankElement,
  GridElement,
  StackElement,
} from '../../main/index.js';
import { Center, Cluster, Column, Columns, Flank, Grid, Stack } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the layout components', () => {
  it('set their elements\' properties, the defaults without them, and render their children', async () => {
    const { container, rerender } = render(
      <>
        <Stack gap="large" align="center">
          <p>A</p>
        </Stack>
        <Cluster justify="end">
          <span>B</span>
        </Cluster>
        <Flank side="end" flankWidth="12em">
          <main>C</main>
          <aside>D</aside>
        </Flank>
        <Grid minColumnWidth="10em">
          <div>E</div>
        </Grid>
        <Center maxWidth="40em" gutter="medium">
          F
        </Center>
      </>,
    );

    await act(settle);

    const [stack, cluster, flank, grid, center] = [...container.children] as [
      StackElement,
      ClusterElement,
      FlankElement,
      GridElement,
      CenterElement,
    ];

    expect(stack.localName).toMatch(/^internal-stack-\d+$/);
    expect([stack.gap, stack.align, cluster.justify, flank.side, flank.flankWidth]).toEqual([
      'large',
      'center',
      'end',
      'end',
      '12em',
    ]);
    expect([grid.minColumnWidth, center.maxWidth, center.gutter]).toEqual(['10em', '40em', 'medium']);
    expect(container.textContent).toBe('ABCDEF');

    rerender(
      <>
        <Stack />
        <Cluster />
        <Flank />
        <Grid />
        <Center />
      </>,
    );
    await act(settle);

    expect([stack.gap, stack.align, cluster.justify, flank.side, flank.flankWidth]).toEqual([
      'medium',
      'stretch',
      'start',
      'start',
      '',
    ]);
    expect([grid.minColumnWidth, center.maxWidth, center.gutter]).toEqual(['15em', '60em', 'none']);
  });

  it('set the columns\' and a column\'s properties, the defaults without them', async () => {
    const { container, rerender } = render(
      <Columns columns={6} gap="small">
        <Column span={2} spanMedium={3} start={4} rowSpan={2}>
          A
        </Column>
      </Columns>,
    );

    await act(settle);

    const columns = container.firstElementChild as ColumnsElement;
    const column = columns.firstElementChild as ColumnElement;

    expect(columns.localName).toMatch(/^internal-columns-\d+$/);
    expect([columns.columns, columns.gap, column.span, column.spanMedium, column.start, column.rowSpan]).toEqual([
      6,
      'small',
      2,
      3,
      4,
      2,
    ]);

    rerender(
      <Columns>
        <Column>A</Column>
      </Columns>,
    );
    await act(settle);

    expect([columns.columns, columns.gap, column.span, column.spanMedium, column.start, column.rowSpan]).toEqual([
      12,
      'medium',
      Infinity,
      null,
      null,
      1,
    ]);
  });
});
