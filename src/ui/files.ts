/** Hands a generated file to the user. False when the share sheet was closed without saving. */
export async function saveFile(name: string, type: string, text: string, share = false) {
  const file = new File([text], name, { type });
  // The share sheet is the dependable way out of an installed app on a phone
  if (share && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}
