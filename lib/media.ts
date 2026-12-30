'use client';

export const VIDEO_MAX_SECONDS = 40;
export const VIDEO_MAX_BYTES = 25 * 1024 * 1024;
export const PHOTO_MAX = 4;
const PHOTO_EDGE = 1600;

export class MediaError extends Error {}

/** Reads a video's length and size without uploading it. */
export function probeVideo(file: File): Promise<{ seconds: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      const info = { seconds: video.duration, width: video.videoWidth, height: video.videoHeight };
      URL.revokeObjectURL(url);
      resolve(info);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new MediaError('This video could not be read. Try an MP4 or MOV file.'));
    };
    video.src = url;
  });
}

function recorderType() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const type of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

/** Copies a frame into a small JPEG to show before the clip is played. */
function snapshot(source: CanvasImageSource, width: number, height: number): Promise<Blob | null> {
  const scale = Math.min(1, 640 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d')?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.72));
}

function makeVideo(src: string, host?: HTMLElement | null) {
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = false;
  video.disableRemotePlayback = true;
  video.preload = 'auto';
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.className = 'aspect-video w-full bg-black object-contain';
  // iPhones pause videos that are not on screen, so the clip plays visibly while it is prepared.
  host?.replaceChildren(video);
  video.src = src;
  return video;
}

function release(video: HTMLVideoElement, url: string, host?: HTMLElement | null) {
  video.pause();
  video.removeAttribute('src');
  video.load();
  if (host && video.parentElement === host) host.replaceChildren();
  URL.revokeObjectURL(url);
}

/** Takes a poster frame from a clip that does not need shrinking. */
export async function videoPoster(file: Blob, host?: HTMLElement | null): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  const video = makeVideo(url, host);
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('read'));
      setTimeout(() => reject(new Error('timeout')), 8000);
    });
    await video.play().catch(() => undefined);
    video.pause();
    video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      setTimeout(resolve, 2500);
    });
    return await snapshot(video, video.videoWidth, video.videoHeight);
  } catch {
    return null;
  } finally {
    release(video, url, host);
  }
}

/**
 * Re-encodes a clip in the browser to an MP4 (or WebM) of at most 720p and about 2.5 Mbps, so a
 * 40 second clip lands near 12 MB and plays on every phone. Sound is dropped. It plays the clip
 * once, start to end, and stops for good at the end, at 40 seconds or if the clip jumps back.
 */
export async function shrinkVideo(file: File, onProgress?: (done: number) => void, host?: HTMLElement | null): Promise<{ blob: Blob; poster: Blob | null }> {
  const type = recorderType();
  if (!type) throw new MediaError('This browser cannot shrink videos. Trim the clip or record at 720p, then try again.');
  const url = URL.createObjectURL(file);
  const video = makeVideo(url, host);
  let stream: MediaStream | null = null;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new MediaError('This video could not be read. Try an MP4 or MOV file.'));
    });
    const length = Math.min(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : VIDEO_MAX_SECONDS, VIDEO_MAX_SECONDS);
    const scale = Math.min(1, 720 / Math.min(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((video.videoWidth * scale) / 2) * 2;
    canvas.height = Math.round((video.videoHeight * scale) / 2) * 2;
    const context = canvas.getContext('2d');
    if (!context) throw new MediaError('This browser cannot shrink videos.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    stream = canvas.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2_500_000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    const stopped = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: type.split(';')[0] }));
    });

    let poster: Promise<Blob | null> | null = null;
    let finished = false;
    let furthest = 0;
    let finish: () => void = () => undefined;
    const ended = new Promise<void>((resolve) => {
      finish = () => {
        if (finished) return;
        finished = true;
        resolve();
      };
    });
    const tick = () => {
      if (finished) return;
      const time = video.currentTime;
      if (time + 0.75 < furthest) return finish();
      furthest = Math.max(furthest, time);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      if (!poster && time >= Math.min(0.5, length / 2)) poster = snapshot(canvas, canvas.width, canvas.height);
      onProgress?.(Math.min(1, time / length));
      if (video.ended || time >= length - 0.04) return finish();
      requestAnimationFrame(tick);
    };
    video.onended = finish;
    video.onpause = () => {
      if (!finished && !video.ended) void video.play().catch(() => undefined);
    };
    const watchdog = setTimeout(finish, (length * 2 + 20) * 1000);

    recorder.start(500);
    await video.play().catch(() => {
      throw new MediaError('The clip would not play here. Try again, or trim it to under 25 MB.');
    });
    requestAnimationFrame(tick);
    await ended;
    clearTimeout(watchdog);
    video.onpause = null;
    video.onended = null;
    video.pause();
    recorder.stop();
    const blob = await stopped;
    onProgress?.(1);
    if (!blob.size) throw new MediaError('Shrinking did not work on this device. Try a shorter clip.');
    if (blob.size > VIDEO_MAX_BYTES) throw new MediaError('Even after shrinking, this clip is over 25 MB. Trim it and try again.');
    return { blob, poster: await (poster ?? snapshot(canvas, canvas.width, canvas.height)) };
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    release(video, url, host);
  }
}

/** Resizes a photo to at most 1600 px on its long edge and saves it as JPEG. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new MediaError(`${file.name} is not a photo.`);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, PHOTO_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    if (!blob) throw new MediaError(`${file.name} could not be prepared.`);
    return blob;
  } catch (error) {
    if (error instanceof MediaError) throw error;
    throw new MediaError(`${file.name} could not be read. Try a JPG or PNG.`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function extFor(blob: Blob) {
  if (blob.type === 'video/quicktime') return 'mov';
  if (blob.type.startsWith('video/webm')) return 'webm';
  if (blob.type.startsWith('video/')) return 'mp4';
  if (blob.type === 'image/png') return 'png';
  if (blob.type === 'image/webp') return 'webp';
  return 'jpg';
}
