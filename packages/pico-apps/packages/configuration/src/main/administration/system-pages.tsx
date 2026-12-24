import { Badge, DescriptionList, DescriptionListItem, Meter } from 'picoui/react';

import { Page } from '../frame/page.js';

export { ServerPage, StoragePage };

function ServerPage() {
  return (
    <Page
      heading="Server"
      subheading="What pico:apps runs on"
      badges={<Badge tone="success" appearance="tinted">Running</Badge>}
    >
      <DescriptionList>
        <DescriptionListItem label="Version">0.0.0</DescriptionListItem>
        <DescriptionListItem label="Address">https://apps.example.com</DescriptionListItem>
        <DescriptionListItem label="Running since">December 20, 2026</DescriptionListItem>
      </DescriptionList>
    </Page>
  );
}

function StoragePage() {
  return (
    <Page heading="Storage" subheading="The room of all users together">
      <Meter label="Disk space" value={38} max={100} valueText="38 of 100 GB" />
    </Page>
  );
}
