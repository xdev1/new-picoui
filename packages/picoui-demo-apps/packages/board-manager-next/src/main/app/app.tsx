import { useRecord, useRouter } from 'app-kit';
import type { ReactElement } from 'react';
import { TbBuilding, TbCalendar, TbLayoutBoard, TbLayoutDashboard, TbPresentation, TbUsers } from 'react-icons/tb';

import { AppFrame, StatusView } from 'picoui/react';

import { domain } from '../domain/domain.js';
import { BoardId, MeetingId, OrganizationId, PersonId } from '../domain/ids.js';
import { BoardPage } from '../features/boards/board-page.js';
import { BoardsPage } from '../features/boards/boards-page.js';
import { HomePage } from '../features/home/home-page.js';
import { MeetingForm } from '../features/meetings/meeting-form.js';
import { MeetingsPage } from '../features/meetings/meetings-page.js';
import { MemberForm } from '../features/members/member-form.js';
import { MembersPage } from '../features/members/members-page.js';
import { OrganizationPage } from '../features/organizations/organization-page.js';
import { OrganizationsPage } from '../features/organizations/organizations-page.js';
import { texts } from '../shared/texts.js';

export { App };

const modules = [
  { id: 'home', label: texts.overview, href: '/', icon: <TbLayoutDashboard /> },
  { id: 'boards', label: texts.boards, href: '/boards', icon: <TbLayoutBoard /> },
  { id: 'meetings', label: texts.meetings, href: '/meetings', icon: <TbCalendar /> },
  { id: 'members', label: texts.members, href: '/members', icon: <TbUsers /> },
  { id: 'organizations', label: texts.organizations, href: '/organizations', icon: <TbBuilding /> },
];

/** The app's frame, and in it the page its path names. */
function App(): ReactElement {
  const { parts, canBack, canForward, navigate, back, forward } = useRouter();
  const [module = 'home', id] = parts;
  const current = modules.find((each) => each.id === module);

  return (
    <AppFrame
      heading="Board Manager"
      icon={<TbPresentation />}
      nav="rail"
      modules={modules}
      active={module}
      homeHref="/"
      crumbs={current === undefined || module === 'home' ? [] : [
        { label: current.label, href: current.href },
        ...(id === undefined ? [] : [{ label: <PageTitle key={id} module={module} id={id} /> }]),
      ]}
      back={canBack ? {} : null}
      forward={canForward ? {} : null}
      onNavigate={navigate}
      onBack={back}
      onForward={forward}
    >
      <main className="app-kit__page">
        <Page module={module} id={id} />
      </main>
    </AppFrame>
  );
}

type PageProps = { module: string; id: string | undefined };

function Page({ module, id }: PageProps) {
  const isNew = id === 'new';

  switch (module) {
    case 'home':
      return <HomePage />;

    case 'boards':
      return id === undefined
        ? <BoardsPage />
        : <BoardPage key={id} id={isNew ? undefined : BoardId.of(id)} />;

    case 'meetings':
      return id === undefined
        ? <MeetingsPage />
        : <MeetingForm key={id} id={isNew ? undefined : MeetingId.of(id)} />;

    case 'members':
      return id === undefined
        ? <MembersPage />
        : <MemberForm key={id} id={isNew ? undefined : PersonId.of(id)} />;

    case 'organizations':
      return id === undefined
        ? <OrganizationsPage />
        : <OrganizationPage key={id} id={isNew ? undefined : OrganizationId.of(id)} />;

    default:
      return <StatusView kind="not-found" />;
  }
}

type PageTitleProps = { module: string; id: string };

/** A record's page in the breadcrumb, by the record's name. */
function PageTitle({ module, id }: PageTitleProps) {
  const isNew = id === 'new';

  switch (module) {
    case 'boards':
      return isNew ? texts.newBoard : <BoardName id={id} />;

    case 'meetings':
      return isNew ? texts.newMeeting : <MeetingTitle id={id} />;

    case 'members':
      return isNew ? texts.newMember : <MemberName id={id} />;

    case 'organizations':
      return isNew ? texts.newOrganization : <OrganizationName id={id} />;

    default:
      return id;
  }
}

const BoardName = ({ id }: { id: string }) => useRecord(domain.entities.board, id).record?.name ?? '…';

const MeetingTitle = ({ id }: { id: string }) => useRecord(domain.entities.meeting, id).record?.title ?? '…';

const MemberName = ({ id }: { id: string }) => useRecord(domain.entities.person, id).record?.name ?? '…';

const OrganizationName = ({ id }: { id: string }) => useRecord(domain.entities.organization, id).record?.name ?? '…';
