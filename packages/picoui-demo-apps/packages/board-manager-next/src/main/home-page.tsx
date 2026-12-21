import { RecordLink, useList, useTexts } from 'app-kit';
import type { ReactElement } from 'react';

import { Card, Grid, PageHeader, Stack, Text } from 'picoui/react';

import { meeting } from './definition.js';

export { HomePage };

const upcoming = {
  where: { status: 'planned' },
  sort: [{ field: 'start', direction: 'asc' }],
  page: { offset: 0, limit: 5 },
} as const;

/** The start page: the next planned meetings, in a card. */
function HomePage(): ReactElement {
  const { records } = useList(meeting, upcoming);
  const { locale } = useTexts();

  return (
    <Stack>
      <PageHeader heading="Board manager" />
      <Grid minColumnWidth="24em">
        <Card heading="The next meetings">
          <Stack gap="small">
            {records.map((each) => (
              <Text key={each.id}>
                <RecordLink to={meeting} id={each.id}>{each.title}</RecordLink>
                {' – '}
                {each.start.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}
              </Text>
            ))}
          </Stack>
        </Card>
      </Grid>
    </Stack>
  );
}
