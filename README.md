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

[Download the latest CSV](https://tesouro-csv-middleman.contesluiz88.workers.dev/tesourotaxasresgate)

The response downloads as `rendimento-resgatar.csv`. The endpoint is public.
If KV is empty, the first request downloads, stores, and returns the CSV. If
the download fails, the endpoint responds with HTTP 502 and a diagnostic reason.
The daily cron uses the same download-and-store logic.

## Deploy

The Cloudflare Git integration should deploy the Worker from this repository
using `wrangler.jsonc` and `src/index.js`. The Worker name in Cloudflare is
`tesouro-csv-middleman`. It is currently available on its `workers.dev` URL;
you can optionally add a custom domain under **Settings → Domains & Routes**.

Scheduled failures are surfaced in the Worker logs and do not replace the
previous KV value. Configure a separate Cloudflare notification if you need an
alert when a scheduled run fails.