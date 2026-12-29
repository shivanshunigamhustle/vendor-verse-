import { isAllowedImage } from "./b2-image-validator";

describe("B2 image signatures", () => {
  it("accepts supported image formats", () => {
    expect(isAllowedImage(Buffer.from([0xff, 0xd8, 0xff]), "image/jpeg")).toBe(true);
    expect(isAllowedImage(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), "image/png")).toBe(true);
    expect(isAllowedImage(Buffer.from("RIFFxxxxWEBP"), "image/webp")).toBe(true);
  });

  it("rejects a PDF even when its content type claims to be an image", () => {
    expect(isAllowedImage(Buffer.from("%PDF-1.7"), "image/jpeg")).toBe(false);
    expect(isAllowedImage(Buffer.from("%PDF-1.7"), "application/pdf")).toBe(false);
  });
});
