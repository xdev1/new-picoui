#!/bin/bash
# A test mail server (GreenMail: IMAP and SMTP in one, mail kept in memory) on the local Supabase network.
docker rm -f organizer-mail >/dev/null 2>&1
docker run -d --name organizer-mail --restart unless-stopped --network supabase_network_pico-apps \
  -p 127.0.0.1:3143:3143 -p 127.0.0.1:3025:3025 \
  -e GREENMAIL_OPTS='-Dgreenmail.setup.test.smtp -Dgreenmail.setup.test.imap -Dgreenmail.hostname=0.0.0.0 -Dgreenmail.users=alex:secret@example.test,anna:secret@example.test,ben:secret@example.test,carla:secret@example.test' \
  greenmail/standalone:2.1.3
