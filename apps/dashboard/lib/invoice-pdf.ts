const waitForImages = async (root: HTMLElement) => {
  const images = Array.from(root.querySelectorAll("img"));

  await Promise.all(
    images.map((image) => {
      if (image.complete) return Promise.resolve();

      return new Promise<void>((resolve) => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
    }),
  );
};

export async function downloadInvoicePdf(
  root: HTMLElement,
  fileName: string,
): Promise<void> {
  await document.fonts.ready;
  await waitForImages(root);

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  const canvas = await html2canvas(root, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    logging: false,
    windowWidth: 1024,
    imageTimeout: 15000,
    onclone: (_document, clonedElement) => {
      clonedElement.style.width = "794px";
      clonedElement.style.maxWidth = "794px";
    },
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;
  const imageData = canvas.toDataURL("image/png");
  const imageHeight = (canvas.height * contentWidth) / canvas.width;

  if (imageHeight <= contentHeight) {
    const top = margin + (contentHeight - imageHeight) / 2;
    pdf.addImage(
      imageData,
      "PNG",
      margin,
      top,
      contentWidth,
      imageHeight,
      undefined,
      "FAST",
    );
  } else {
    let heightLeft = imageHeight;
    let position = margin;

    pdf.addImage(
      imageData,
      "PNG",
      margin,
      position,
      contentWidth,
      imageHeight,
      undefined,
      "FAST",
    );
    heightLeft -= contentHeight;

    while (heightLeft > 0) {
      position = margin - (imageHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(
        imageData,
        "PNG",
        margin,
        position,
        contentWidth,
        imageHeight,
        undefined,
        "FAST",
      );
      heightLeft -= contentHeight;
    }
  }

  pdf.save(fileName);
}
