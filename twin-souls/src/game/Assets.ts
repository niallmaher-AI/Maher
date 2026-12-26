/** Where the picture and model files live. Vite copies everything in public/ into the finished game unchanged. */
export const asset = (path: string): string => `${import.meta.env.BASE_URL}assets/${path}`;

/** Reads a picture's pixels, for the few places that need the numbers rather than a texture. */
export async function pixels(path: string, size: number): Promise<Uint8ClampedArray> {
  const image = new Image(); image.src = asset(path); await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true })!; c.drawImage(image, 0, 0, size, size);
  return c.getImageData(0, 0, size, size).data;
}
