export function attachDocumentPreview(previewWindow, documentData) {
  const doc = previewWindow?.document;
  if (!doc) return;

  const saveButton = doc.getElementById("save-pdf");
  const closeButton = doc.getElementById("close-window");
  const note = doc.getElementById("save-note");
  const paper = doc.getElementById("document-paper");

  closeButton?.addEventListener("click", () => previewWindow.close());
  if (!saveButton || !paper) return;

  saveButton.addEventListener("click", async () => {
    saveButton.disabled = true;
    saveButton.textContent = "Формирование PDF…";
    if (note) note.textContent = "Подготавливаем документ формата А4…";

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("https://esm.sh/html2canvas@1.4.1"),
        import("https://esm.sh/jspdf@2.5.2")
      ]);

      await doc.fonts?.ready;
      const canvas = await html2canvas(paper, {
        scale: 3,
        backgroundColor: "#fbf8f0",
        width: Math.round(paper.getBoundingClientRect().width),
        useCORS: true,
        logging: false,
        windowWidth: Math.max(320, Math.round(previewWindow.innerWidth || paper.getBoundingClientRect().width))
      });

      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.96), "JPEG", 0, 0, 210, 297, undefined, "FAST");

      const type = String(documentData?.document_type || "Документ");
      const number = String(documentData?.document_number ?? "");
      const safeName = (type + "_№" + number).replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]/g, "_");
      pdf.save(safeName + ".pdf");

      if (note) note.textContent = "Готово! PDF сохранён на устройстве.";
      saveButton.textContent = "PDF сохранён";
    } catch (error) {
      console.error("Document PDF export failed:", error);
      if (note) note.textContent = "Не удалось сформировать PDF. Проверь подключение к интернету и попробуй ещё раз.";
      saveButton.disabled = false;
      saveButton.textContent = "↓ Повторить сохранение";
    }
  });
}
