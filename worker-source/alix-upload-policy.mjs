// Container checks catch mislabeled files. They do not certify the contents.
export const uploadMime = (value) => String(value || "").split(";")[0].trim().toLowerCase();

const imageTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const videoTypes = new Set(["video/mp4", "video/quicktime", "video/webm"]);
const audioTypes = new Set(["audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg", "audio/wav", "audio/x-wav", "audio/aac"]);
export function inlineUploadMime(kind, mime) {
  return (kind === "image" ? imageTypes : kind === "video" ? videoTypes : kind === "audio" ? audioTypes : null)?.has(mime) ?? false;
}

export function matchesUploadHeader(bytes, mime) {
  const signature = (...values) => values.every((value, index) => bytes[index] === value);
  const at = (offset, literal) => Array.from(literal).every((char, index) => bytes[offset + index] === char.charCodeAt(0));
  switch (mime) {
    case "image/png": return signature(137, 80, 78, 71, 13, 10, 26, 10);
    case "image/jpeg": return signature(255, 216, 255);
    case "image/gif": return at(0, "GIF87a") || at(0, "GIF89a");
    case "image/webp": return at(0, "RIFF") && at(8, "WEBP");
    case "video/mp4":
    case "video/quicktime":
    case "audio/mp4": return bytes.length >= 12 && at(4, "ftyp");
    case "video/webm":
    case "audio/webm": return signature(26, 69, 223, 163);
    case "audio/mpeg": return at(0, "ID3") || (bytes.length >= 2 && bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0);
    case "audio/aac": return bytes.length >= 2 && bytes[0] === 255 && (bytes[1] & 0xf6) === 0xf0;
    case "audio/ogg": return at(0, "OggS");
    case "audio/wav":
    case "audio/x-wav": return at(0, "RIFF") && at(8, "WAVE");
    case "application/pdf": return at(0, "%PDF-");
    default: return false;
  }
}

export async function uploadHeader(blob) {
  return new Uint8Array(await blob.slice(0, 16).arrayBuffer());
}

// Pass bytes over a private Worker service binding. A clean verdict is explicit.
export async function scanUpload(env, stream, mime, required = false) {
  if (!env.UPLOAD_SCANNER) {
    if (stream) await stream.cancel().catch(() => {});
    return required || env.UPLOAD_SCANNER_REQUIRED === "true" ? 503 : 204;
  }
  let timeout;
  const abort = new AbortController();
  try {
    const verdict = await Promise.race([
      env.UPLOAD_SCANNER.fetch("https://upload-scanner.internal/scan", {
        method: "POST", headers: { "Content-Type": mime }, body: stream, signal: abort.signal,
      }),
      new Promise((_, reject) => {
        timeout = setTimeout(() => { abort.abort(); reject(new Error("Upload scan timeout")); }, 15000);
      }),
    ]);
    if (verdict.body) await verdict.body.cancel();
    return verdict.status === 204 || verdict.status === 422 ? verdict.status : 503;
  } catch {
    return 503;
  } finally {
    clearTimeout(timeout);
  }
}

export function scanUploadError(status) {
  return status === 422 ? "Attachment did not pass the malware scan" : "Attachment scanning is unavailable. Try again later.";
}
