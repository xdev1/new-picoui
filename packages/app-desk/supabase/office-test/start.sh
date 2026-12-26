#!/bin/bash
# A Euro-Office document server to try the app "Office" with, on the local Supabase network: the browser reaches it
# at http://localhost:8080, the Edge Functions at http://office-docs. Its secret is only for this local server.
docker rm -f office-docs >/dev/null 2>&1
docker run -d --name office-docs --restart unless-stopped --network supabase_network_pico-apps \
  -p 127.0.0.1:8080:80 \
  -e JWT_ENABLED=true -e JWT_SECRET=office-test-secret-of-at-least-32-characters \
  ghcr.io/euro-office/documentserver:latest
