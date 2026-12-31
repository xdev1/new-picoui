import type { ViewRecordOf } from 'domain-spec';
import type { ReactElement } from 'react';

import { DescriptionList, DescriptionListItem } from 'picoui/react';

import type { domain } from '../../domain/domain.js';
import { texts } from '../../shared/texts.js';

export { AgendaDetail, hasDetail };

type AgendaItem = ViewRecordOf<typeof domain.entities.agendaItem>;

const hasDetail = ({ description, minutes, decision }: AgendaItem): boolean =>
  Boolean(description || minutes || decision);

/** An item's long texts, those it has. */
function AgendaDetail({ item: { description, minutes, decision } }: { item: AgendaItem }): ReactElement {
  return (
    <DescriptionList className="board-manager-next__agenda-detail">
      {description && <DescriptionListItem label={texts.description}>{description}</DescriptionListItem>}
      {minutes && <DescriptionListItem label={texts.minutes}>{minutes}</DescriptionListItem>}
      {decision && <DescriptionListItem label={texts.decision}>{decision}</DescriptionListItem>}
    </DescriptionList>
  );
}
