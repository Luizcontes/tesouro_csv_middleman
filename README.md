# tesouro_csv_middleman

Cloudflare Worker that refreshes the Tesouro Direto CSV once a day and serves
the latest successful copy as a download.


## Configuration

`wrangler.jsonc` configures the Worker, its `CSV_STORE` KV binding, and a daily
cron trigger at 02:00 UTC. This is 02:00 in London during winter and 03:00
during British Summer Time.

The KV namespace binding and ID must match the namespace created in Cloudflare.
The current binding is `CSV_STORE`, connected to `TESOURO_CSV`.

## Download URL

After adding a custom domain to the Worker in Cloudflare, download the CSV at:

`https://<your-worker-domain>/tesourotaxasresgate`

The response downloads as `rendimento-resgatar.csv`. The endpoint is public.

## Deploy

The Cloudflare Git integration should deploy the Worker from this repository
using `wrangler.jsonc` and `src/index.js`. The Worker name in Cloudflare must be
`tesouro-csv-middleman`. After deployment, add the desired custom domain under
the Worker’s **Settings → Domains & Routes**.

Scheduled failures are surfaced in the Worker logs and do not replace the
previous KV value. Configure a separate Cloudflare notification if you need an
alert when a scheduled run fails.