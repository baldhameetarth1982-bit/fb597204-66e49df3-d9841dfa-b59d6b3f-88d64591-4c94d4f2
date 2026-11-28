import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBillPdf } from "../../src/lib/bill-download";

const mocks = vi.hoisted(() => ({
  toCanvas: vi.fn(), save: vi.fn(), addImage: vi.fn(), addPage: vi.fn(),
}));
vi.mock("html-to-image", () => ({ toCanvas: mocks.toCanvas }));
vi.mock("jspdf", () => ({
  jsPDF: class {
    internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
    save = mocks.save;
    addImage = mocks.addImage;
    addPage = mocks.addPage;
  },
}));

class ElementStub {
  className = "";
  classList = { add: vi.fn() };
  remove = vi.fn();
  setAttribute = vi.fn();
  appendChild = vi.fn();
  cloneNode() { return new ElementStub(); }
}

describe("existing bill downloads", () => {
  let host: ElementStub;
  let fetchSpy: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.clearAllMocks();
    host = new ElementStub();
    fetchSpy = vi.fn(() => { throw new Error("Network access forbidden during a bill download"); });
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("HTMLElement", ElementStub);
    vi.stubGlobal("document", {
      fonts: { ready: Promise.resolve() },
      body: { appendChild: vi.fn() },
      createElement: (tag: string) => tag === "canvas"
        ? { width: 0, height: 0, getContext: () => ({ drawImage: vi.fn() }) }
        : host,
    });
    mocks.toCanvas.mockResolvedValue({ width: 720, height: 960 });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("uses the stored bill number for each download, without a network write", async () => {
    const sheet = new ElementStub() as unknown as HTMLElement;
    await downloadBillPdf(sheet, "B-00001");
    await downloadBillPdf(sheet, "B-00001");
    expect(mocks.save.mock.calls).toEqual([["bill-B-00001.pdf"], ["bill-B-00001.pdf"]]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(host.remove).toHaveBeenCalledTimes(2);
  });

  it("does not allocate a new bill number when the stored number is missing", async () => {
    await expect(downloadBillPdf(new ElementStub() as unknown as HTMLElement, " ")).rejects.toThrow("Bill number unavailable");
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.toCanvas).not.toHaveBeenCalled();
  });

  it("cleans up temporary bill content on an export failure and does not report a saved file", async () => {
    mocks.toCanvas.mockRejectedValueOnce(new Error("Render failed"));
    await expect(downloadBillPdf(new ElementStub() as unknown as HTMLElement, "B-00001")).rejects.toThrow("Render failed");
    expect(host.remove).toHaveBeenCalledTimes(1);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("keeps a long stored bill in one multi-page PDF instead of issuing another bill", async () => {
    mocks.toCanvas.mockResolvedValueOnce({ width: 720, height: 2400 });
    await downloadBillPdf(new ElementStub() as unknown as HTMLElement, "B-00001");
    expect(mocks.addPage).toHaveBeenCalledTimes(2);
    expect(mocks.save).toHaveBeenCalledExactlyOnceWith("bill-B-00001.pdf");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});