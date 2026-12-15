const action = "weltcup-contact";
const verifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const esc = value => value.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);

function response(content, status = 200) {
  return new Response(content, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, noarchive",
      "Content-Security-Policy": "default-src 'none'; script-src https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    }
  });
}

function page(inner, status = 200, widget = false) {
  return response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Weltcup-Helferkontakt | Jungfrau-Tächi</title><style>body{max-width:36rem;margin:4rem auto;padding:0 1rem;font:1.1rem/1.5 system-ui}button{font:inherit;padding:.5rem}a{overflow-wrap:anywhere}</style>${widget ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ""}<main><h1>Weltcup-Helferkontakt</h1>${inner}<p><a href="https://jungfrau-taechi.ch/club#clubleben">Zurück zur Clubagenda</a></p></main></html>`, status);
}

export function createHandler(verify = fetch) {
  return async (request, env) => {
    const url = new URL(request.url);
    if (url.pathname !== "/") return response("Nicht gefunden", 404);
    if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET || !env.CONTACT_EMAIL || !env.REVEAL_LIMITER || !env.CONTACT_HOSTNAME || env.CONTACT_HOSTNAME !== url.hostname) {
      return page("<p>Der Kontakt ist im Moment nicht verfügbar.</p>", 503);
    }
    const form = `<form method="post"><div class="cf-turnstile" data-sitekey="${esc(env.TURNSTILE_SITE_KEY)}" data-action="${action}"></div><button type="submit">E-Mail-Adresse anzeigen</button></form>`;
    const retry = (text, status) => page(`<p role="alert">${text}</p>${form}`, status, true);
    if (request.method === "GET") return page("<p>Bitte bestätige, dass du ein Mensch bist, um die E-Mail-Adresse für Helferinnen und Helfer anzuzeigen.</p>" + form, 200, true);
    if (request.method !== "POST") return response("Nicht erlaubt", 405);
    if (request.headers.get("Origin") !== url.origin || !/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("Content-Type") || "")) return response("Ungültige Anfrage", 403);
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip) return response("Ungültige Anfrage", 403);
    try {
      if (!(await env.REVEAL_LIMITER.limit({key:ip})).success) return retry("Zu viele Versuche. Bitte warte kurz.", 429);
      // Limit the decoded input as well as the advertised request size.
      if (Number(request.headers.get("Content-Length")) > 4096) return response("Anfrage zu gross", 413);
      const reader = request.body?.getReader();
      let body = "";
      let length = 0;
      const decoder = new TextDecoder();
      if (reader) {
        for (;;) {
          const {done, value} = await reader.read();
          if (done) break;
          length += value.byteLength;
          if (length > 4096) { await reader.cancel(); return response("Anfrage zu gross", 413); }
          body += decoder.decode(value, {stream:true});
        }
        body += decoder.decode();
      }
      const token = new URLSearchParams(body).get("cf-turnstile-response");
      if (!token || token.length > 2048) return retry("Bitte schliesse zuerst die Prüfung ab.", 400);
      const checked = await verify(verifyUrl, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:token,remoteip:ip}), signal:AbortSignal.timeout(5000)});
      if (!checked.ok) return retry("Die Prüfung ist gerade nicht verfügbar. Bitte versuche es erneut.", 503);
      const result = await checked.json();
      if (!result.success || result.hostname !== env.CONTACT_HOSTNAME || result.action !== action) return retry("Die Prüfung war nicht erfolgreich. Bitte versuche es erneut.", 403);
      if (!/^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(env.CONTACT_EMAIL)) return page("<p>Der Kontakt ist im Moment nicht verfügbar.</p>", 503);
      const email = esc(env.CONTACT_EMAIL);
      return page(`<p>Helferanmeldung bei Lupo: <a href="mailto:${email}">${email}</a></p>`);
    } catch {
      return retry("Die Prüfung ist gerade nicht verfügbar. Bitte versuche es erneut.", 503);
    }
  };
}

export default { fetch: createHandler() };
