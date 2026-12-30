import type { RecordOf } from 'domain-spec';
import type { ReactElement } from 'react';

import { DescriptionList, DescriptionListItem } from 'picoui/react';

import type { agendaItem } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { AgendaDetail, hasDetail };

type AgendaItem = RecordOf<typeof agendaItem>;

const hasDetail = ({ description, minutes, decision }: AgendaItem): boolean =>
  Boolean(description || minutes || decision);

type AgendaDetailProps = { item: AgendaItem };

/** An item's long texts, those it has. */
function AgendaDetail({ item: { description, minutes, decision } }: AgendaDetailProps): ReactElement {
  const t = useText();

  return (
    <DescriptionList className="board-manager-next__agenda-detail">
      {description && <DescriptionListItem label={t('description')}>{description}</DescriptionListItem>}
      {minutes && <DescriptionListItem label={t('minutes')}>{minutes}</DescriptionListItem>}
      {decision && <DescriptionListItem label={t('decision')}>{decision}</DescriptionListItem>}
    </DescriptionList>
  );
}
