import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CenterElement, ClusterElement, FlankElement, GridElement, StackElement } from '../../main/index.js';
import { Center, Cluster, Flank, Grid, Stack } from '../../main/react/index.js';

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
});
