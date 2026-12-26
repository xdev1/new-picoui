"""Fills the test mail server: a few people who wrote each other over the last days."""
import base64, imaplib, smtplib, time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import format_datetime, make_msgid

HOST = '127.0.0.1'
people = {'alex': 'Alex Morgan', 'anna': 'Anna Berger', 'ben': 'Ben Okafor', 'carla': 'Carla Jiménez'}
now = datetime.now(timezone.utc)
ids = {}
png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==')

def address(user):
    return f'{people[user]} <{user}@example.test>'

def imap(user):
    client = imaplib.IMAP4(HOST, 3143)
    client.login(user, 'secret')
    return client

def mail(key, sender, to, subject, text, hours_ago, cc=(), reply=None, html=None, files=(), flags=None):
    message = EmailMessage()
    message['From'] = address(sender)
    message['To'] = ', '.join(address(user) for user in to)
    if cc:
        message['Cc'] = ', '.join(address(user) for user in cc)
    message['Subject'] = subject
    when = now - timedelta(hours=hours_ago)
    message['Date'] = format_datetime(when)
    message['Message-ID'] = ids[key] = make_msgid(domain='example.test')
    if reply:
        message['In-Reply-To'] = ids[reply]
        message['References'] = ids[reply]
    message.set_content(text)
    if html:
        message.add_alternative(html, subtype='html')
    for name, kind, content in files:
        main, sub = kind.split('/')
        message.add_attachment(content, maintype=main, subtype=sub, filename=name)

    receivers = [f'{user}@example.test' for user in (*to, *cc)]
    with smtplib.SMTP(HOST, 3025) as smtp:
        smtp.login(sender, 'secret')
        smtp.send_message(message, f'{sender}@example.test', receivers)

    # The sender's copy, as a mail program keeps it.
    client = imap(sender)
    client.create('Sent')
    client.append('Sent', '\\Seen', imaplib.Time2Internaldate(when.timestamp()), message.as_bytes())
    client.logout()
    marks.append((key, to + tuple(cc), flags or {}))

marks = []
agenda = b'Agenda\n\n1. Numbers of the quarter\n2. The launch plan\n3. Open points\n'
csv = 'Month;Revenue;Costs\nOctober;120400;88100\nNovember;131900;90250\nDecember;97300;84000\n'.encode()

mail('kickoff', 'anna', ('alex', 'ben', 'carla'), 'Kick-off for the spring release',
     'Hi all,\n\nthe kick-off is on Monday at 10:00 in the large room. The agenda is attached.\n\nAnna',
     96, files=[('agenda.txt', 'text/plain', agenda)], flags={'alex': 'seen star', 'ben': 'seen', 'carla': 'seen'})
mail('kickoff-ben', 'ben', ('anna',), 'Re: Kick-off for the spring release',
     'Works for me. Can we add ten minutes for the migration?\n\nBen\n\n> the kick-off is on Monday at 10:00',
     94, cc=('alex', 'carla'), reply='kickoff', flags={'anna': 'seen', 'alex': 'seen', 'carla': 'seen'})
mail('kickoff-alex', 'alex', ('anna',), 'Re: Kick-off for the spring release',
     'I am in. I will bring the numbers.\n\nAlex', 93, cc=('ben', 'carla'), reply='kickoff',
     flags={'anna': 'seen answered', 'ben': 'seen'})
mail('numbers', 'carla', ('alex',), 'Quarterly numbers',
     'Hi Alex,\n\nhere are the numbers of the quarter as a table and as a file.\n\nCarla',
     70, html='''<html><body style="font-family:sans-serif">
<p>Hi Alex,</p><p>here are the <b>numbers of the quarter</b>:</p>
<table border="1" cellpadding="6" style="border-collapse:collapse">
<tr style="background:#eef"><th>Month</th><th>Revenue</th><th>Costs</th></tr>
<tr><td>October</td><td align="right">120,400</td><td align="right">88,100</td></tr>
<tr><td>November</td><td align="right">131,900</td><td align="right">90,250</td></tr>
<tr><td>December</td><td align="right">97,300</td><td align="right">84,000</td></tr></table>
<p>More on <a href="https://example.org/reports">the reports page</a>.</p><p>Carla</p></body></html>''',
     files=[('numbers.csv', 'text/csv', csv)], flags={'alex': 'seen star'})
mail('numbers-re', 'alex', ('carla',), 'Re: Quarterly numbers',
     'Thanks, Carla. December looks low, is something missing?\n\nAlex', 68, reply='numbers', flags={'carla': 'seen'})
mail('numbers-re2', 'carla', ('alex',), 'Re: Quarterly numbers',
     'Yes: two invoices are booked in January. I will send an update tomorrow.\n\nCarla', 50, reply='numbers-re')
mail('umlaut', 'anna', ('alex',), 'Grüße aus Zürich – Übergabe am Freitag',
     'Hallo Alex,\n\nschöne Grüße aus Zürich! Die Übergabe für das Büro ist am Freitag um 14 Uhr.\nKönntest du die Schlüssel mitbringen?\n\nViele Grüße\nAnna', 30)
mail('lunch', 'ben', ('alex', 'anna', 'carla'), 'Lunch on Thursday?',
     'Anyone up for lunch on Thursday? The new place around the corner has a good menu.\n\nBen', 26,
     flags={'anna': 'seen', 'carla': 'seen'})
mail('lunch-anna', 'anna', ('ben',), 'Re: Lunch on Thursday?', 'Yes, 12:30?\n\nAnna', 25, cc=('alex', 'carla'),
     reply='lunch', flags={'ben': 'seen'})
mail('logo', 'carla', ('anna', 'alex'), 'Logo draft',
     'A first draft of the logo is in this mail.\n\nCarla', 20,
     html='<html><body><p>A first draft of the logo:</p><p><img alt="Logo" width="120" height="120" '
          'src="data:image/png;base64,' + base64.b64encode(png).decode() + '"></p><p>Carla</p></body></html>',
     files=[('logo.png', 'image/png', png)], flags={'anna': 'seen'})
mail('review', 'alex', ('ben',), 'Review of the migration plan',
     'Hi Ben,\n\ncould you look at the migration plan until Wednesday? The open points are in section 3.\n\nAlex', 12,
     flags={'ben': 'seen star'})
mail('review-re', 'ben', ('alex',), 'Re: Review of the migration plan',
     'Done. Two remarks:\n\n- The backup step comes too late.\n- Section 3 needs an owner.\n\nBen', 5, reply='review')
mail('news', 'carla', ('alex', 'anna', 'ben'), 'Office closed between the years',
     'The office is closed from December 28 to January 1. Have a good time!\n\nCarla', 3)
mail('ping', 'anna', ('alex',), 'Call at 3?', 'Do you have ten minutes at 3?\n\nAnna', 1)

time.sleep(1)

# What the readers did with their mail, and some folders of their own.
for user in people:
    client = imap(user)
    for name in ('Drafts', 'Trash', 'Junk', 'Archive', 'Projects', '"Projects/Spring release"'):
        client.create(name)
    client.select('INBOX')
    for key, readers, flags in marks:
        if user not in readers:
            continue
        _, found = client.search(None, 'HEADER', 'Message-ID', ids[key])
        for uid in found[0].split():
            wanted = flags.get(user, '')
            for word, flag in (('seen', '\\Seen'), ('star', '\\Flagged'), ('answered', '\\Answered')):
                if word in wanted:
                    client.store(uid, '+FLAGS', flag)
            if key.startswith('kickoff') and user == 'alex':
                client.copy(uid, '"Projects/Spring release"')
                client.store(uid, '+FLAGS', '\\Deleted')
    client.expunge()
    client.logout()

junk = EmailMessage()
junk['From'] = 'Prize Office <win@lottery.invalid>'
junk['To'] = address('alex')
junk['Subject'] = 'You have won!!!'
junk['Date'] = format_datetime(now - timedelta(hours=40))
junk.set_content('Claim your prize today.')
client = imap('alex')
client.append('Junk', '', imaplib.Time2Internaldate((now - timedelta(hours=40)).timestamp()), junk.as_bytes())
for name in ('INBOX', 'Sent', 'Junk', '"Projects/Spring release"'):
    print('alex', name, client.select(name)[1][0].decode())
client.logout()
