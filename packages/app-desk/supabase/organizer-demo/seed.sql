-- Demo content for the organizer of one account in one workspace: address books with contacts, calendars with
-- events and tasks, around today. Run by `seed.sh`; psql's variables `email` and `tenant` (the workspace's slug).
-- It only adds, and does nothing for an account that has events, contacts or tasks there already.
select set_config('seed.email', :'email', false), set_config('seed.tenant', :'tenant', false) \gset

do $$
declare
  account uuid;
  workspace uuid;
  today date := current_date;
  -- This week's Monday.
  monday date := date_trunc('week', current_date)::date;
  book_work uuid;
  book_personal uuid;
  book_collected uuid;
  cal_work uuid;
  cal_personal uuid;
  cal_family uuid;
  cal_birthdays uuid;
  cal_holidays uuid;
  week integer;
begin
  select id into account from auth.users where email = current_setting('seed.email');
  select id into workspace from public.tenants where slug = current_setting('seed.tenant');

  if account is null or workspace is null then
    raise exception 'There is no such account or workspace.';
  end if;

  if not exists (select from public.tenant_apps where tenant_id = workspace and app_id = 'organizer') then
    raise exception 'The workspace has no organizer installed.';
  end if;

  if exists (select from public.organizer_events where tenant_id = workspace and user_id = account)
    or exists (select from public.organizer_contacts where tenant_id = workspace and user_id = account)
    or exists (select from public.organizer_tasks where tenant_id = workspace and user_id = account)
  then
    raise notice 'The account has content there already: nothing added.';
    return;
  end if;

  -- The books and the calendars; one of a name that is there (the first "Personal") is used.
  insert into public.organizer_address_books (tenant_id, user_id, name)
  select workspace, account, name from unnest(array['Personal', 'Work', 'Collected addresses']) as name
  on conflict (tenant_id, user_id, name) do nothing;

  insert into public.organizer_calendars (tenant_id, user_id, name, color)
  values
    (workspace, account, 'Personal', 'light-dark(#2b8a3e, #69db7c)'),
    (workspace, account, 'Work', 'light-dark(#1c6fc4, #74c0fc)'),
    (workspace, account, 'Family', 'light-dark(#d9480f, #ffa94d)'),
    (workspace, account, 'Birthdays', 'light-dark(#a61e8c, #f29fdc)'),
    (workspace, account, 'Holidays', 'light-dark(#c92a2a, #ff8787)')
  on conflict (tenant_id, user_id, name) do nothing;

  select id into book_work from public.organizer_address_books
  where tenant_id = workspace and user_id = account and name = 'Work';
  select id into book_personal from public.organizer_address_books
  where tenant_id = workspace and user_id = account and name = 'Personal';
  select id into book_collected from public.organizer_address_books
  where tenant_id = workspace and user_id = account and name = 'Collected addresses';

  select id into cal_work from public.organizer_calendars
  where tenant_id = workspace and user_id = account and name = 'Work';
  select id into cal_personal from public.organizer_calendars
  where tenant_id = workspace and user_id = account and name = 'Personal';
  select id into cal_family from public.organizer_calendars
  where tenant_id = workspace and user_id = account and name = 'Family';
  select id into cal_birthdays from public.organizer_calendars
  where tenant_id = workspace and user_id = account and name = 'Birthdays';
  select id into cal_holidays from public.organizer_calendars
  where tenant_id = workspace and user_id = account and name = 'Holidays';

  insert into public.organizer_contacts
    (tenant_id, user_id, book_id, first_name, last_name, company, role, emails, phones, address, birthday, note)
  values
    (workspace, account, book_work, 'Anna', 'Berger', 'Example Ltd.', 'Head of product',
      '[{"label": "Work", "value": "anna.berger@example.com"}]',
      '[{"label": "Work", "value": "+49 30 5550 101"}, {"label": "Mobile", "value": "+49 170 5550 102"}]',
      array['Example Street 12', '10115 Berlin', 'Germany'], '1986-05-09', 'Best reached in the morning.'),
    (workspace, account, book_work, 'David', 'Kim', 'Example Ltd.', 'Designer',
      '[{"label": "Work", "value": "david.kim@example.com"}]',
      '[{"label": "Work", "value": "+49 30 5550 117"}]', null, null, null),
    (workspace, account, book_work, 'Laura', 'Novak', 'Example Ltd.', 'Finance',
      '[{"label": "Work", "value": "laura.novak@example.com"}]',
      '[{"label": "Work", "value": "+49 30 5550 124"}]', null, null, null),
    (workspace, account, book_work, 'Marco', 'Rossi', 'Rossi Trade Fairs', 'Account manager',
      '[{"label": "Work", "value": "marco.rossi@example.org"}]',
      '[{"label": "Work", "value": "+39 02 5550 140"}]',
      array['Via Esempio 4', '20121 Milan', 'Italy'], null, null),
    (workspace, account, book_work, 'Sofia', 'Lind', 'Lind Consulting', 'Consultant',
      '[{"label": "Work", "value": "sofia.lind@example.org"}]',
      '[{"label": "Mobile", "value": "+46 70 5550 155"}]', null, null, null),
    (workspace, account, book_personal, 'Clara', 'Hoffmann', null, null,
      '[{"label": "Private", "value": "clara@example.net"}]',
      '[{"label": "Mobile", "value": "+49 171 5550 161"}]',
      array['Garden Lane 3', '14467 Potsdam', 'Germany'], '1990-12-29', 'Likes books and plants.'),
    (workspace, account, book_personal, 'Tom', 'Hansen', null, null,
      '[{"label": "Private", "value": "tom@example.net"}]',
      '[{"label": "Mobile", "value": "+49 172 5550 163"}, {"label": "Home", "value": "+49 30 5550 164"}]',
      null, '1987-08-21', null),
    (workspace, account, book_personal, 'Emma', 'Fischer', null, null,
      '[{"label": "Private", "value": "emma@example.net"}]',
      '[{"label": "Mobile", "value": "+49 173 5550 167"}]', null, '1992-01-08', null),
    (workspace, account, book_personal, 'Ben', 'Fischer', null, null,
      '[{"label": "Private", "value": "ben@example.net"}]',
      '[{"label": "Mobile", "value": "+49 173 5550 168"}]', null, '1989-12-14', null),
    (workspace, account, book_personal, 'Julia', 'Weber', 'Dental practice Weber', 'Dentist',
      '[{"label": "Work", "value": "practice@example.net"}]',
      '[{"label": "Work", "value": "+49 30 5550 180"}]',
      array['Main Street 12', '10117 Berlin', 'Germany'], null, null),
    (workspace, account, book_collected, 'Nora', 'Olsen', null, null,
      '[{"label": "Private", "value": "nora.olsen@example.org"}]', '[]', null, null, null),
    (workspace, account, book_collected, 'Peter', 'Schmidt', 'Schmidt Printing', null,
      '[{"label": "Private", "value": "peter.schmidt@example.org"}]', '[]', null, null, null);

  -- What comes back every week, some weeks before and after this one.
  for week in -4..4 loop
    insert into public.organizer_events (tenant_id, user_id, calendar_id, title, starts, ends, description)
    values
      (workspace, account, cal_work, 'Team meeting',
        (monday + week * 7)::text || 'T09:30', (monday + week * 7)::text || 'T10:30', 'Room Berlin'),
      (workspace, account, cal_work, 'One-on-one with Anna',
        (monday + week * 7 + 1)::text || 'T14:00', (monday + week * 7 + 1)::text || 'T14:30', null),
      (workspace, account, cal_personal, 'Yoga',
        (monday + week * 7 + 2)::text || 'T18:30', (monday + week * 7 + 2)::text || 'T19:45', 'Studio at the park'),
      (workspace, account, cal_family, 'Swimming lesson',
        (monday + week * 7 + 4)::text || 'T15:30', (monday + week * 7 + 4)::text || 'T16:30', null);
  end loop;

  insert into public.organizer_events (tenant_id, user_id, calendar_id, title, starts, ends, description)
  values
    (workspace, account, cal_work, 'Quarterly planning',
      (monday + 1)::text || 'T10:00', (monday + 1)::text || 'T12:00', 'Bring the budget'),
    (workspace, account, cal_work, 'Design review',
      (monday + 2)::text || 'T13:00', (monday + 2)::text || 'T14:30', 'Room Lisbon'),
    (workspace, account, cal_work, 'Interview: developer',
      (monday + 3)::text || 'T11:00', (monday + 3)::text || 'T12:00', 'Video call'),
    (workspace, account, cal_work, 'Customer call', today::text || 'T15:00', today::text || 'T15:45', null),
    (workspace, account, cal_personal, 'Dentist',
      (today + 1)::text || 'T08:00', (today + 1)::text || 'T08:45', 'Dr. Weber, Main Street 12'),
    (workspace, account, cal_personal, 'Dinner with Tom',
      (today + 2)::text || 'T19:00', (today + 2)::text || 'T21:30', 'Trattoria Roma'),
    (workspace, account, cal_family, 'Parents’ evening',
      (today + 6)::text || 'T19:00', (today + 6)::text || 'T20:30', null),
    (workspace, account, cal_family, 'Visit the grandparents', (monday + 5)::text, (monday + 6)::text, null),
    (workspace, account, cal_work, 'Trade fair', (monday + 8)::text, (monday + 10)::text, 'Hall 4, booth 12'),
    (workspace, account, cal_birthdays, 'Clara’s birthday', (today + 3)::text, null, null),
    (workspace, account, cal_birthdays, 'Ben’s birthday', (today - 9)::text, null, null),
    (workspace, account, cal_birthdays, 'Emma’s birthday', (today + 16)::text, null, null),
    (workspace, account, cal_holidays, 'Public holiday', (monday + 11)::text, null, null);

  insert into public.organizer_tasks (tenant_id, user_id, calendar_id, title, priority, due, progress)
  values
    (workspace, account, cal_work, 'Finish the slides', 'high', today, 60),
    (workspace, account, cal_work, 'Send the budget', 'high', today - 2, 25),
    (workspace, account, cal_work, 'Check the invoice', 'normal', today + 1, 0),
    (workspace, account, cal_work, 'Book the train to the fair', 'normal', today + 4, 0),
    (workspace, account, cal_family, 'Buy a gift for Clara', 'normal', today + 2, 0),
    (workspace, account, cal_personal, 'Compare insurances', 'low', today + 20, 10),
    (workspace, account, cal_personal, 'Repair the bike', 'low', null, 0),
    (workspace, account, cal_family, 'Sort the holiday photos', 'low', null, 40),
    (workspace, account, cal_work, 'Write the meeting notes', 'normal', today - 1, 100),
    (workspace, account, cal_personal, 'Renew the passport', 'high', today - 6, 100);

  raise notice 'Demo content added.';
end;
$$;
