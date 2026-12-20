import type { ReactNode } from 'react';

import { Breadcrumb, Card } from '../../../main/react/index.js';

export type { BreadcrumbFixtureProps, CardFixtureProps };
export { BreadcrumbFixture, CardFixture };

type CardFixtureProps = {
  heading?: string;
  footer?: string;
};

// What a server renders (`ssr.server.test.tsx`, into `card.html`) and the browser hydrates (`ssr.browser.test.tsx`).
function CardFixture({ heading = 'Next meetings', footer = '3 entries' }: CardFixtureProps): ReactNode {
  return (
    <Card heading={heading} footer={footer}>
      <p id="content">Content</p>
    </Card>
  );
}

type BreadcrumbFixtureProps = {
  board?: string;
  onNavigate?: (href: string) => void;
};

// A breadcrumb: its entries are a property without an attribute, the last one's label is React's (in its slot).
function BreadcrumbFixture({ board = 'Supervisory Board', onNavigate }: BreadcrumbFixtureProps): ReactNode {
  const items = [
    { label: 'Home', href: '/' },
    { label: 'Boards', href: '/boards' },
    { label: <em id="board">{board}</em> },
  ];

  return <Breadcrumb items={items} label="Path" onNavigate={onNavigate} />;
}
