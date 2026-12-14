import type { MeetingStatus } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { Badge } from '../../shared/ui/layout.js';

export { MinutesBadge, StatusBadge };

function StatusBadge({ status }: { status: MeetingStatus }) {
  const t = useTranslate();

  // The accent, gray for a cancelled meeting: no green and yellow badges.
  return (
    <Badge gray={status === 'Cancelled'}>
      {t(`statuses.${status}`)}
    </Badge>
  );
}

// Only a held meeting has minutes: a draft until they are approved.
function MinutesBadge(
  { meeting }: { meeting: { status: MeetingStatus; minutesApproved: boolean } },
) {
  const t = useTranslate();

  if (meeting.status !== 'Held') {
    return null;
  }

  return meeting.minutesApproved
    ? <Badge variant="filled">{t('meetings.minutesApprovedBadge')}</Badge>
    : <Badge variant="outline">{t('meetings.minutesDraftBadge')}</Badge>;
}
