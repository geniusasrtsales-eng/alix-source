<!-- coderabbit-ai-generated:v1 -->

# Upload safety rollout

The ALIX web and API Workers check the uploaded bytes against the supported media type before publishing them. Chat responses only render known raster image, audio and video types inline. Other chat files download as binary attachments, including older files. Both kinds of chat response include a sandbox policy and disable MIME sniffing.

## Connect a malware scanner

Configure a private Worker service binding named `UPLOAD_SCANNER` on **both** `alix-app` and `alix-api`. The binding sends `POST /scan` with the raw upload as the body and the normalized MIME type in `Content-Type`. Configure the scanner to inspect the entire file, including archives it accepts, before returning a verdict:

- `204`: the full file was scanned and accepted.
- `422`: the file was rejected.
- Other statuses, timeouts and connection failures are treated as a scanner outage. The upload is not published.

The scanner needs to support files up to 100 MB or reject files above its own limit. It must never report files as clean if they were only partially inspected or skipped by the engine. Keep the original upload private; no filename, account ID or ticket details are needed by the scanner. The app Worker temporarily stores chat files in its private R2 bucket while scanning them; no chat attachment record is created until the scan passes.

Generic chat files and support PDFs require the binding. Set `UPLOAD_SCANNER_REQUIRED=true` on both Workers to also require scanning of media and support images, even when the service binding is missing. With neither the binding nor this variable set, supported media and support images are checked by file signature only. Existing uploads are not scanned retroactively.

## Verify before promoting

Ship the shared module `worker-source/alix-upload-policy.mjs` with both Workers if deploying an unbundled release. In an isolated environment, verify that a normal upload succeeds, the scanner's harmless antivirus test file is refused, a scanner outage publishes no attachment, and an existing chat document downloads rather than rendering. There is no database migration.
