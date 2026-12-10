# payment-sync

Runs every ~5 minutes to reconcile unpaid Flutterwave payments.

Scheduling options (pick one):
- Supabase hosted cron: cron.supabase.com — schedule a GET/POST to the URL below.
- Self-hosted cron (e.g., a cron job on the server) — same URL.
- pg_cron: NOT usable here (Supabase's managed Postgres lacks pg_net_http/plhttp, so SQL cannot call the Flutterwave API).

URL: https://xsbvnvbajcfaggqufyrb.supabase.co/functions/v1/payment-sync
