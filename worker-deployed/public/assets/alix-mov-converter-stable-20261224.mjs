// Convert locally in a dedicated worker so large videos never leave the device
// until the existing upload begins. One conversion runs at a time.
const base = '/assets/ffmpeg-0.12.15/';
let queue = Promise.resolve();

function aborted(signal) {
  if (signal?.aborted) throw new DOMException('Conversion cancelled', 'AbortError');
}

async function loadConverter(signal) {
  const download = new AbortController();
  const message = 'Video converter could not be downloaded. Check your connection and retry.';
  let timeout, cancel;
  const interrupted = new Promise((_, reject) => {
    cancel = () => reject(new DOMException('Conversion cancelled', 'AbortError'));
    signal?.addEventListener('abort', cancel, { once: true });
    timeout = setTimeout(() => reject(new Error(message)), 45000);
  });
  try {
    return await Promise.race([
      interrupted,
      Promise.all([
        import('/assets/ffmpeg-0.12.15/index.js'),
        ...[0, 1, 2, 3].map(async n => {
          const res = await fetch(base + 'core.wasm.part0' + n, { signal: download.signal });
          if (!res.ok) throw new Error(message);
          return res.arrayBuffer();
        })
      ])
    ]);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
    download.abort();
  }
}

async function convert(file, { signal, onProgress } = {}) {
  aborted(signal);
  let ffmpeg, wasmUrl, timeout, cancel;
  try {
    onProgress?.(null, 'Preparing video converter…');
    const [{ FFmpeg }, ...parts] = await loadConverter(signal);
    aborted(signal);
    wasmUrl = URL.createObjectURL(new Blob(parts, { type: 'application/wasm' }));
    ffmpeg = new FFmpeg();
    cancel = () => ffmpeg.terminate();
    signal?.addEventListener('abort', cancel, { once: true });
    // Terminating the worker also releases its WebAssembly memory and files.
    timeout = setTimeout(() => ffmpeg.terminate(), 45000);
    onProgress?.(null, 'Preparing video…');
    await ffmpeg.load({ coreURL: location.origin + base + 'core.js', wasmURL: wasmUrl });
    clearTimeout(timeout);
    timeout = setTimeout(() => ffmpeg.terminate(), 600000);
    aborted(signal);
    ffmpeg.on('progress', data => {
      if (Number.isFinite(data.progress)) onProgress?.(Math.max(0, Math.min(99, Math.round(data.progress * 100))), 'Converting video…');
    });
    await ffmpeg.writeFile('input.mov', new Uint8Array(await file.arrayBuffer()));
    aborted(signal);
    onProgress?.(0, 'Converting video…');
    const result = await ffmpeg.exec([
      '-i', 'input.mov', '-map', '0:v:0', '-map', '0:a:0?',
      '-vf', "scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
      '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '25', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', 'output.mp4'
    ]);
    aborted(signal);
    if (result !== 0) throw new Error('This video could not be converted. Try exporting it as MP4 and adding it again.');
    const bytes = await ffmpeg.readFile('output.mp4');
    aborted(signal);
    if (!bytes.length) throw new Error('This video could not be converted. Try exporting it as MP4 and adding it again.');
    if (bytes.length > 100 * 1024 * 1024) throw new Error('The converted video is larger than 100 MB. Try a shorter video.');
    return new File([bytes], (file.name.replace(/\.[^.]+$/, '') || 'video') + '.mp4', { type: 'video/mp4', lastModified: file.lastModified });
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Conversion cancelled', 'AbortError');
    if (error instanceof Error && /converter could not be downloaded|video could not be converted|larger than 100 MB/i.test(error.message)) throw error;
    throw new Error('Could not convert this video on this device. Try a shorter video or export it as MP4 and retry.');
  } finally {
    clearTimeout(timeout);
    if (cancel) signal?.removeEventListener('abort', cancel);
    if (ffmpeg) ffmpeg.terminate();
    if (wasmUrl) URL.revokeObjectURL(wasmUrl);
  }
}

export function convertMovToMp4(file, options) {
  const result = queue.catch(() => {}).then(() => convert(file, options));
  queue = result.catch(() => {});
  return result;
}
