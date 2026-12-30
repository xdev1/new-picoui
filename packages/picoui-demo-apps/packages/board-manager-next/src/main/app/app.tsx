// The app: its modules, how each shows its entity, on the business of `../domain/`.

import { defineApp, entityModule, page } from 'app-kit';
import { TbBuilding, TbCalendar, TbLayoutBoard, TbLayoutDashboard, TbPresentation, TbUsers } from 'react-icons/tb';

import { domain } from '../domain/domain.js';
import { board, meeting, organization, person } from '../domain/entities.js';
import { BoardForm } from '../features/boards/board-form.js';
import { BoardsPage } from '../features/boards/boards-page.js';
import { HomePage } from '../features/home/home-page.js';
import { MeetingForm } from '../features/meetings/meeting-form.js';
import { MeetingsPage } from '../features/meetings/meetings-page.js';
import { MemberForm } from '../features/members/member-form.js';
import { MembersPage } from '../features/members/members-page.js';
import { OrganizationForm } from '../features/organizations/organization-form.js';
import { OrganizationsPage } from '../features/organizations/organizations-page.js';
import { en } from '../shared/texts/en.js';

export { app };

const app = defineApp({
  domain,
  title: 'Board Manager',
  icon: <TbPresentation />,
  home: page(HomePage, { icon: <TbLayoutDashboard /> }),
  texts: en,
  modules: {
    boards: entityModule(board, {
      icon: <TbLayoutBoard />,
      list: BoardsPage,
      page: BoardForm,
      create: BoardForm,
    }),
    meetings: entityModule(meeting, {
      icon: <TbCalendar />,
      list: MeetingsPage,
      // In the dialog of "New" on a board's page.
      form: ['board', 'title', ['start', 'location']],
      page: MeetingForm,
      create: MeetingForm,
    }),
    members: entityModule(person, {
      icon: <TbUsers />,
      list: MembersPage,
      page: MemberForm,
      create: MemberForm,
    }),
    organizations: entityModule(organization, {
      icon: <TbBuilding />,
      list: OrganizationsPage,
      page: OrganizationForm,
      create: OrganizationForm,
    }),
  },
});
