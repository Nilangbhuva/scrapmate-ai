import { MAX_CHAT_IMAGE_EDGE, MAX_CHAT_IMAGE_FILE_BYTES, MAX_CHAT_IMAGE_OUTPUT_BYTES } from "@/lib/chat-image-constraints";

const supportedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The photo could not be prepared. Try another image."));
    }, "image/jpeg", quality);
  });
}

function readAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("The photo could not be read."));
    reader.onerror = () => reject(new Error("The photo could not be read."));
    reader.readAsDataURL(blob);
  });
}

export async function prepareChatImage(file: File) {
  if (!supportedTypes.has(file.type)) throw new Error("Choose a JPEG, PNG, or WebP photo.");
  if (file.size > MAX_CHAT_IMAGE_FILE_BYTES) throw new Error("Choose a photo under 12 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This photo could not be opened. Try a JPEG, PNG, or WebP image.");
  }

  try {
    const scale = Math.min(1, MAX_CHAT_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("The photo could not be prepared. Try another image.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.84, 0.72, 0.6]) {
      const blob = await canvasToJpeg(canvas, quality);
      if (blob.size <= MAX_CHAT_IMAGE_OUTPUT_BYTES) return await readAsDataUrl(blob);
    }
    throw new Error("That photo is still too large after compression. Choose a simpler or smaller photo.");
  } finally {
    bitmap.close();
  }
}
