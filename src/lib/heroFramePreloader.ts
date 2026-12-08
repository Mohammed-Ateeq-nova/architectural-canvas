// Module-level hero video preloader with streaming progress tracking
export const HERO_VIDEO_PATH =
  '/enchantress_AI_generated-Picsart-BackgroundRemover_f095cd50_1080p_gwr_video_mvp.mp4';
const FALLBACK_TOTAL_BYTES = 1541462;

let preloadPromise: Promise<string> | null = null;
let preloadedVideoUrl: string | null = null;
let currentProgress = 0;
let isReady = false;

type ProgressListener = (progress: number, priorityReady: boolean, allReady: boolean) => void;
const listeners = new Set<ProgressListener>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener(currentProgress, isReady, isReady);
    } catch (e) {
      console.error('Error in hero preload listener:', e);
    }
  });
}

export function subscribeHeroPreload(listener: ProgressListener): () => void {
  listeners.add(listener);
  listener(currentProgress, isReady, isReady);
  return () => {
    listeners.delete(listener);
  };
}

export function getHeroVideoUrl(): string {
  return preloadedVideoUrl ?? HERO_VIDEO_PATH;
}

export function isHeroPriorityReady(): boolean {
  return isReady;
}

export function isHeroPreloaded(): boolean {
  return isReady;
}

export function isHeroAllReady(): boolean {
  return isReady;
}

export function startHeroPreload(onProgress?: (progress: number) => void): Promise<string> {
  if (onProgress) {
    subscribeHeroPreload((progress) => onProgress(progress));
  }

  if (preloadPromise) {
    return preloadPromise;
  }

  if (typeof window === 'undefined') {
    return Promise.resolve(HERO_VIDEO_PATH);
  }

  preloadPromise = (async () => {
    try {
      const response = await fetch(HERO_VIDEO_PATH);
      if (!response.ok) {
        throw new Error(`Failed to fetch hero video: ${response.status}`);
      }

      const contentLengthHeader = response.headers.get('Content-Length');
      const totalBytes = contentLengthHeader
        ? parseInt(contentLengthHeader, 10) || FALLBACK_TOTAL_BYTES
        : FALLBACK_TOTAL_BYTES;

      if (!response.body) {
        const blob = await response.blob();
        preloadedVideoUrl = URL.createObjectURL(blob);
        currentProgress = 100;
        isReady = true;
        notifyListeners();
        return preloadedVideoUrl;
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let receivedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          receivedBytes += value.byteLength;
          currentProgress = Math.min(99, Math.round((receivedBytes / totalBytes) * 100));
          notifyListeners();
        }
      }

      const blob = new Blob(chunks as BlobPart[], { type: 'video/mp4' });
      preloadedVideoUrl = URL.createObjectURL(blob);
      currentProgress = 100;
      isReady = true;
      notifyListeners();
      return preloadedVideoUrl;
    } catch (error) {
      console.error('Hero video preload failed, falling back to direct path:', error);
      preloadedVideoUrl = HERO_VIDEO_PATH;
      currentProgress = 100;
      isReady = true;
      notifyListeners();
      return HERO_VIDEO_PATH;
    }
  })();

  return preloadPromise;
}
