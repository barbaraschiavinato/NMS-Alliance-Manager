// Browser only: scales a picture down and re-encodes it before it is uploaded. Photos stay JPEG, the rest becomes WebP
// (PNG where the browser cannot encode WebP), which keeps transparency. The original file is returned whenever this
// cannot be done or would not make it smaller, so an upload never fails because of it.
export async function shrinkImage(file: File, maxSide: number): Promise<File> {
  let bitmap: ImageBitmap | undefined;
  try {
    bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const target = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, target, 0.85));
    if (!blob || blob.size >= file.size) return file;
    const extension = blob.type.split("/")[1].replace("jpeg", "jpg");
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.${extension}`, { type: blob.type });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
