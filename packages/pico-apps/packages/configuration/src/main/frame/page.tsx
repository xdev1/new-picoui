import type { ReactNode } from 'react';

import { PageHeader, Stack } from 'picoui/react';

export { Page };

type PageProps = {
  heading: string;
  subheading: string;
  badges?: ReactNode;
  actions?: ReactNode;
  /** For a table, which needs the room. */
  isWide?: boolean;
  children: ReactNode;
};

/** The page of a tree's entry: its header above its content. */
function Page({ heading, subheading, badges, actions, isWide = false, children }: PageProps) {
  return (
    <Stack className={`configuration__content${isWide ? ' configuration__content--wide' : ''}`}>
      <PageHeader heading={heading} subheading={subheading} badges={badges} actions={actions} />
      {children}
    </Stack>
  );
}
