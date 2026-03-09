/**
 * Adds a textual watermark to an image specified by a base64 data URL.
 * @param base64Image The base64 data URL of the image.
 * @returns A Promise that resolves with the base64 data URL of the watermarked image.
 */
export const addWatermark = (base64Image: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Image;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Could not get canvas context'));
      }

      canvas.width = img.width;
      canvas.height = img.height;

      // Draw the original image
      ctx.drawImage(img, 0, 0);

      // Prepare watermark text
      const watermarkText = "Tạo bởi Thầy Nguyễn Đức Duy";
      const fontSize = Math.max(14, Math.round(canvas.width / 50)); // Responsive font size
      ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)"; // White with 60% opacity
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";

      // Add a subtle shadow for better readability
      ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      // Draw the watermark at the bottom-right corner
      const padding = 10;
      ctx.fillText(watermarkText, canvas.width - padding, canvas.height - padding);

      // Resolve with the new data URL
      resolve(canvas.toDataURL('image/png'));
    };

    img.onerror = (error) => {
      reject(error);
    };
  });
};
