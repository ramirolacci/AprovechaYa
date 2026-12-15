/**
 * Re-codifica la imagen en un canvas para eliminar metadatos EXIF
 * (GPS, modelo de dispositivo, fecha interna) y reducir peso antes de subir.
 */
export async function stripExifAndCompress(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<Blob> {
  if (typeof window === "undefined") {
    throw new Error("stripExifAndCompress solo puede ejecutarse en el navegador");
  }

  const imageBitmap = await createImageBitmap(file);
  const scale = imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const targetWidth = Math.round(imageBitmap.width * scale);
  const targetHeight = Math.round(imageBitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    imageBitmap.close();
    throw new Error("No se pudo inicializar el contexto gráfico");
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("No se pudo procesar la imagen"));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality
    );
  });
}
