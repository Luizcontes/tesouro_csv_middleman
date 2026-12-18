const CSV_URL =
  "https://www.tesourodireto.com.br/documents/d/guest/rendimento-resgatar-csv";
const CSV_KEY = "latest.csv";
const DOWNLOAD_PATH = "/tesourotaxasresgate";

function csvResponse(csv, updatedAt) {
  const headers = new Headers({
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="rendimento-resgatar.csv"',
    "X-Content-Type-Options": "nosniff",
  });

  if (updatedAt) {
    headers.set("X-Data-Updated-At", String(updatedAt));
  }

  return new Response(csv, { headers });
}

async function downloadAndStoreCsv(env, updatedAt) {
  const response = await fetch(CSV_URL, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "text/csv,text/plain,application/octet-stream,*/*",
      "Accept-Language": "en-GB,en;q=0.9",
    },
  });

  if (!response.ok) {
    const body = (await response.text()).replace(/\s+/g, " ").trim().slice(0, 180);
    const statusText = response.statusText ? ` ${response.statusText}` : "";
    const bodyDetail = body ? `; response: ${body}` : "";
    throw new Error(
      `Source download returned HTTP ${response.status}${statusText}${bodyDetail}`,
    );
  }

  const csv = await response.text();
  const contentType = response.headers.get("content-type") || "";

  if (!csv.trim()) {
    throw new Error("Source returned an empty response");
  }

  if (
    contentType.toLowerCase().includes("text/html") ||
    /<(?:!doctype\s+html|html\b)/i.test(csv.slice(0, 512))
  ) {
    const preview = csv.replace(/\s+/g, " ").trim().slice(0, 180);
    throw new Error(
      `Source returned HTML instead of CSV (Content-Type: ${contentType || "unknown"}); response: ${preview}`,
    );
  }

  const updatedAtIso = updatedAt.toISOString();
  await env.CSV_STORE.put(CSV_KEY, csv, {
    metadata: { updatedAt: updatedAtIso },
  });

  return { csv, updatedAt: updatedAtIso };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "GET" || url.pathname !== DOWNLOAD_PATH) {
      return new Response("Not found", { status: 404 });
    }

    const { value, metadata } = await env.CSV_STORE.getWithMetadata(CSV_KEY);

    if (value !== null) {
      return csvResponse(value, metadata && metadata.updatedAt);
    }

    try {
      const { csv, updatedAt } = await downloadAndStoreCsv(env, new Date());
      return csvResponse(csv, updatedAt);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return new Response(`CSV download failed: ${reason}`, {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }
  },

  async scheduled(controller, env) {
    const scheduledAt = new Date(controller.scheduledTime);
    try {
      await downloadAndStoreCsv(env, scheduledAt);
    } catch (error) {
      console.error("Scheduled CSV refresh failed", {
        cron: controller.cron,
        scheduledAt: scheduledAt.toISOString(),
        error:
          error instanceof Error
            ? {
                name: error.name,
                message: error.message,
                stack: error.stack,
              }
            : String(error),
      });
      throw error;
    }
  },
};
