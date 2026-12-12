"use client";

/** Opens the browser's print dialog (where "Save as PDF" lives too). Without script there's nothing to click. */
export function PrintButton() {
  return (
    <>
      <noscript>
        <style>{"[data-print]{display:none}"}</style>
      </noscript>
      <button
        type="button"
        data-print
        onClick={() => window.print()}
        className="m-ghost"
      >
        Print or save as PDF
      </button>
    </>
  );
}
