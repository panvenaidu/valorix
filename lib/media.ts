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

/**
 * Re-encodes a video in the browser at up to 720p and 60 fps with a capped bit rate,
 * so a 40 second clip stays well under the 25 MB limit. Sound is dropped.
 */
export async function shrinkVideo(file: File, onProgress?: (done: number) => void): Promise<Blob> {
  const type = recorderType();
  if (!type) throw new MediaError('This browser cannot shrink videos. Trim it or record at 720p, then try again.');
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new MediaError('This video could not be read. Try an MP4 or MOV file.'));
  });
  const scale = Math.min(1, 720 / Math.min(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((video.videoWidth * scale) / 2) * 2;
  canvas.height = Math.round((video.videoHeight * scale) / 2) * 2;
  const context = canvas.getContext('2d');
  if (!context) throw new MediaError('This browser cannot shrink videos.');
  const stream = canvas.captureStream(60);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 3_500_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: type.split(';')[0] }));
  });
  let frame = 0;
  const draw = () => {
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    onProgress?.(Math.min(1, video.currentTime / Math.min(video.duration, VIDEO_MAX_SECONDS)));
    if (!video.ended && video.currentTime < VIDEO_MAX_SECONDS) frame = requestAnimationFrame(draw);
  };
  recorder.start(1000);
  await video.play();
  draw();
  await new Promise<void>((resolve) => {
    const stop = () => resolve();
    video.onended = stop;
    video.ontimeupdate = () => video.currentTime >= VIDEO_MAX_SECONDS && stop();
  });
  cancelAnimationFrame(frame);
  video.pause();
  recorder.stop();
  stream.getTracks().forEach((track) => track.stop());
  URL.revokeObjectURL(url);
  const blob = await done;
  if (blob.size > VIDEO_MAX_BYTES) throw new MediaError('Even after shrinking, this clip is over 25 MB. Trim it and try again.');
  return blob;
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
