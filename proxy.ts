const TARGET_BASE = "https://deb.debian.org/debian";
const PORT = 8443;

// CORSヘッダーを付与するヘルパー関数
function addCorsHeaders(headers: Headers, origin: string | null) {
  // 必要に応じて特定のオリジン（例: "https://localhost:3000"）に制限してください
  headers.set("Access-Control-Allow-Origin", origin || "*");
  headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "*");
  headers.set("Access-Control-Expose-Headers", "*");
  headers.set("Access-Control-Max-Age", "86400");
}

Deno.serve(
  {
    port: PORT,
    hostname: "localhost",
//    cert: await Deno.readTextFile("./cert.pem"),
//    key: await Deno.readTextFile("./key.pem"),
  },
  async (req: Request) => {
    const origin = req.headers.get("Origin");

    // プリフライトリクエスト (OPTIONS) の処理
    if (req.method === "OPTIONS") {
      const headers = new Headers();
      addCorsHeaders(headers, origin);
      return new Response(null, { status: 204, headers });
    }

    // 転送先URLの組み立て (例: https://localhost:8443/dists/... -> https://deb.debian.org/debian/dists/...)
    const url = new URL(req.url);
    const targetUrl = `${TARGET_BASE}${url.pathname}${url.search}`;

    // リクエストヘッダーの調整
    const proxyHeaders = new Headers(req.headers);
    proxyHeaders.delete("host"); // 転送先のHostヘッダーを自動設定させるため削除

    try {
      const upstreamRes = await fetch(targetUrl, {
        method: req.method,
        headers: proxyHeaders,
        // GET/HEAD 以外を許可する場合は body を渡す
        body: req.method !== "GET" && req.method !== "HEAD" ? req.body : null,
        redirect: "follow",
      });

      // レスポンスヘッダーのコピーとCORSヘッダーの付与
      const resHeaders = new Headers(upstreamRes.headers);
      addCorsHeaders(resHeaders, origin);

      // 圧縮コンテンツの二重デコード問題を防ぐため、fetchが自動展開した場合は削除
      resHeaders.delete("content-encoding");
      resHeaders.delete("content-length");

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: resHeaders,
      });
    } catch (error) {
      console.error("Proxy error:", error);
      const errHeaders = new Headers({ "Content-Type": "text/plain" });
      addCorsHeaders(errHeaders, origin);
      return new Response("Bad Gateway", { status: 502, headers: errHeaders });
    }
  }
);
