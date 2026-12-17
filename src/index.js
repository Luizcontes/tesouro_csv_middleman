const CSV_URL =
  "https://www.tesourodireto.com.br/documents/d/guest/rendimento-resgatar-csv";
const CSV_KEY = "latest.csv";
const DOWNLOAD_PATH = "/tesourotaxasresgate";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method !== "GET" || url.pathname !== DOWNLOAD_PATH) {
      return new Response("Not found", { status: 404 });
    }

    const { value, metadata } = await env.CSV_STORE.getWithMetadata(CSV_KEY);

    if (value === null) {
      return new Response("CSV is not available yet", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const headers = new Headers({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rendimento-resgatar.csv"',
      "X-Content-Type-Options": "nosniff",
    });

    if (metadata && metadata.updatedAt) {
      headers.set("X-Data-Updated-At", String(metadata.updatedAt));
    }

    return new Response(value, { headers });
  },

  async scheduled(controller, env) {
    const scheduledAt = new Date(controller.scheduledTime);

    const response = await fetch(CSV_URL, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/csv,text/plain,application/octet-stream,*/*",
        "Accept-Language": "en-GB,en;q=0.9",
      },
    });

    if (!response.ok) {
      throw new Error(`CSV download failed with HTTP ${response.status}`);
    }

    const csv = await response.text();
    const contentType = response.headers.get("content-type") || "";

    if (
      !csv.trim() ||
      contentType.toLowerCase().includes("text/html") ||
      /<(?:!doctype\s+html|html\b)/i.test(csv.slice(0, 512))
    ) {
      throw new Error("The source did not return CSV content");
    }

    await env.CSV_STORE.put(CSV_KEY, csv, {
      metadata: { updatedAt: scheduledAt.toISOString() },
    });
  },
};
