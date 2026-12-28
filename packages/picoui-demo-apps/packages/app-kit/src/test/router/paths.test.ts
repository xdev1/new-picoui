import { expect, test } from 'vitest';

import { pathFrom, routeOf } from '../../main/router/paths.js';

test('a path and its parts', () => {
  expect(pathFrom('meetings', 'm1', undefined)).toBe('/meetings/m1');
  expect(pathFrom()).toBe('/');
  expect(routeOf('/')).toEqual({});
  expect(routeOf('/meetings')).toEqual({ module: 'meetings' });
  expect(routeOf('/meetings/m1/agenda')).toEqual({ module: 'meetings', id: 'm1', tab: 'agenda' });
  expect(routeOf('/meetings/m1/agenda/x')).toEqual({ lost: true });
});

test('a part with signs of an address comes back as it is', () => {
  expect(routeOf(pathFrom('files', 'a/b #1?'))).toEqual({ module: 'files', id: 'a/b #1?' });
  expect(routeOf('/files/100%')).toEqual({ module: 'files', id: '100%' });
});
