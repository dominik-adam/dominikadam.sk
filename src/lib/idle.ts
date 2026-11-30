/**
 * Marks the page idle (`<html data-idle>`) while the window is unfocused or the tab is hidden, so CSS
 * can pause the background mesh. A tab left open on a second monitor then costs close to nothing.
 */
export function isIdle(doc: Pick<Document, "hidden" | "hasFocus">): boolean {
  return doc.hidden || !doc.hasFocus();
}

export function watchIdle(win: Window = window): void {
  const doc = win.document;
  const update = () => {
    if (isIdle(doc)) doc.documentElement.dataset["idle"] = "";
    else delete doc.documentElement.dataset["idle"];
  };
  win.addEventListener("focus", update);
  win.addEventListener("blur", update);
  doc.addEventListener("visibilitychange", update);
  update();
}
