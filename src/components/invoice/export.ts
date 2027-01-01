import { toast } from "@/components/ui/toast";
import { downloadBlob } from "@/lib/download";
import { buildInvoiceView, invoiceFileName } from "@/lib/invoice-view";
import type { Invoice } from "@/lib/schema";
import { useStore } from "@/lib/store";

async function renderPdf(invoice: Invoice): Promise<Blob> {
  // The PDF library is large, so it loads on first use.
  const { renderInvoicePdf } = await import("./InvoicePdf");
  return renderInvoicePdf(buildInvoiceView(invoice, useStore.getState().logos));
}

function reportFailure(error: unknown) {
  console.error("Could not create the PDF", error);
  toast("The PDF could not be created. Reload the page and try again.", { tone: "error" });
}

export async function downloadInvoice(invoice: Invoice): Promise<void> {
  try {
    downloadBlob(await renderPdf(invoice), invoiceFileName(invoice.number));
  } catch (error) {
    reportFailure(error);
    return;
  }
  const { reserveNumber, setInvoiceStatus } = useStore.getState();
  reserveNumber(invoice.id);
  if (invoice.status === "draft") {
    toast(`Invoice ${invoice.number} downloaded.`, {
      action: { label: "Mark as sent", onClick: () => setInvoiceStatus(invoice.id, "sent") },
    });
  }
}

/** Opens the same PDF in a new tab, ready to print. */
export async function printInvoice(invoice: Invoice): Promise<void> {
  // Opened before the async work, otherwise browsers block it as a pop-up.
  const tab = window.open("", "_blank");
  if (!tab) {
    toast("Your browser blocked the print tab. Allow pop-ups, or download the PDF instead.", {
      tone: "error",
    });
    return;
  }
  tab.document.title = `Invoice ${invoice.number}`;
  tab.document.body.textContent = "Preparing your invoice…";
  try {
    const url = URL.createObjectURL(await renderPdf(invoice));
    tab.location.href = url;
    useStore.getState().reserveNumber(invoice.id);
  } catch (error) {
    tab.close();
    reportFailure(error);
  }
}
