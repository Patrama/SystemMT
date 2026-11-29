import { portalConfig } from "@/config/portal";

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error(portalConfig.copy.fileUnreadable));
    };
    reader.onerror = () => reject(new Error(portalConfig.copy.fileUnreadable));
    reader.readAsDataURL(blob);
  });
}

function tooLargeError(): Error {
  const mb = portalConfig.upload.maxRawBytes / (1024 * 1024);
  const label = mb.toFixed(1).replace(/\.0$/, "");
  return new Error(`File is too large. Keep it under ${label} MB.`);
}

async function compressImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const edge = portalConfig.upload.maxImageEdgePx;
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error(portalConfig.copy.fileUnreadable);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", portalConfig.upload.jpegQuality);
    });
    if (!blob) throw new Error(portalConfig.copy.fileUnreadable);
    return readAsDataUrl(blob);
  } finally {
    bitmap.close();
  }
}

export async function fileToDataUrl(file: File): Promise<string> {
  let dataUrl: string;
  if (file.type.startsWith("image/")) {
    try {
      dataUrl = await compressImage(file);
    } catch {
      if (file.size > portalConfig.upload.maxRawBytes) throw tooLargeError();
      dataUrl = await readAsDataUrl(file);
    }
  } else {
    if (file.size > portalConfig.upload.maxRawBytes) throw tooLargeError();
    dataUrl = await readAsDataUrl(file);
  }
  if (dataUrl.length > portalConfig.upload.maxDataUrlChars) throw tooLargeError();
  return dataUrl;
}
