import sharp from "sharp";
export async function processLogo(inputBuffer, removeBg = true) {
    let buffer = inputBuffer;
    if (removeBg) {
        try {
            const { removeBackground } = await import("@imgly/background-removal-node");
            const blob = await removeBackground(buffer);
            const arrayBuffer = await blob.arrayBuffer();
            buffer = Buffer.from(arrayBuffer);
        }
        catch {
            // If background removal fails, proceed without it
        }
    }
    const logo = await sharp(buffer)
        .trim({ threshold: 10 })
        .resize(640, 160, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
        .png()
        .toBuffer();
    return logo;
}
