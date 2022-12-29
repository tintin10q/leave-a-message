/**
 * Copy text to clipboard using execCommand
 * @param text
 */
function copyToClipboard(text: string): void {
  const elem = document.createElement("textarea");
  elem.value = text;
  document.body.appendChild(elem);
  elem.select();
  document.execCommand("copy");
  document.body.removeChild(elem);
}

/**
 * Copy text to clipboard using the real api but if it fails uses the execCommand.
 * @param text
 */
export function copyTextToClipboard(text: string): Promise<void> {
  try {
    return navigator.clipboard.writeText(text);
  } catch {
    console.error(
      "Couldn't copy to clipboard using clipboard api falling back to execcommand"
    );
    return new Promise((resolve) => resolve(copyToClipboard(text)));
  }
}

/**
 * Copy text to clipboard using the real api and not the execCommand. Using ClipBoardItem.
 * Not supported in firefox
 * @param text
 */
function copyTextToClipboardAPI(text: string): Promise<void> {
  const type = "text/plain";
  const blob = new Blob([text], { type });
  const data = [new ClipboardItem({ [type]: blob })];

  return navigator.clipboard.write(data);
}
