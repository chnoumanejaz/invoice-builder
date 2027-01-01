const MAX_WIDTH = 480;
const MAX_HEIGHT = 200;
const MAX_LENGTH = 300_000;

/** Shrinks an uploaded image so it fits comfortably in localStorage. */
export async function readLogo(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("That image could not be read. Try a PNG or JPEG.");
    });
    // SVGs without a size report 0, so fall back to the full box.
    const width = image.naturalWidth || MAX_WIDTH;
    const height = image.naturalHeight || MAX_HEIGHT;
    const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not process the image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = canvas.toDataURL("image/png");
    if (png.length <= MAX_LENGTH) return png;
    // Photos compress far better as JPEG, which needs a solid background.
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}
