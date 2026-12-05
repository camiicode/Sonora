export const FALLBACK_ACCENT = '#10b981';

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) =>
    Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Extracts a dominant/accent color from an image URL using a hidden canvas.
 * Falls back to FALLBACK_ACCENT when the image cannot be read.
 */
export async function extractDominantColor(
  src: string | null | undefined
): Promise<string> {
  if (!src) return FALLBACK_ACCENT;

  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) {
          resolve(FALLBACK_ACCENT);
          return;
        }
        context.drawImage(image, 0, 0, size, size);
        const { data } = context.getImageData(0, 0, size, size);

        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 128) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (count === 0) {
          resolve(FALLBACK_ACCENT);
          return;
        }
        resolve(rgbToHex(Math.round(r / count), Math.round(g / count), Math.round(b / count)));
      } catch {
        resolve(FALLBACK_ACCENT);
      }
    };
    image.onerror = () => resolve(FALLBACK_ACCENT);
    image.src = src;
  });
}
