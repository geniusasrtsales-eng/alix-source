<!-- coderabbit-ai-generated:v1 -->

# Previewing the ALIX API Worker

Cloudflare does not generate [Version URLs](https://developers.cloudflare.com/workers/configuration/previews/) for Workers that implement Durable Objects. An empty `urls` list for an uploaded `alix-api` version is expected even when Version URLs are enabled. The API exports `MessengerRoom`, `PresenceHub`, and `RateLimiter`.

Use [Worker Previews](https://developers.cloudflare.com/workers/previews/) with Wrangler 4.135 or later. In the Preview configuration, bind those three classes to isolated namespaces, use a separate D1 database with the release schema, and set `APP_ORIGIN` and `API_ORIGIN` to the Preview URL. Signup and login need `APP_ORIGIN` to set the session cookie. Use synthetic accounts and test resources, including a fake or isolated email service when testing delivery. Smoke test health, signup and session, messaging, and access from both the owner of a restricted post and another account before promoting the production version.
