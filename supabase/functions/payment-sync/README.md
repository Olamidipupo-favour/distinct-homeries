# payment-sync

Runs every ~5 minutes (schedule via cron.supabase.com or Supabase scheduled functions).

URL: https://xsbvnvbajcfaggqufyrb.supabase.co/functions/v1/payment-sync

Checks unpaid orders with total > 0, queries the Flutterwave API for each
`order_number` as `tx_ref`, and if the transaction succeeded, records the
payment and marks the order `payment_status = 'paid'`.
