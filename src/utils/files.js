/** File name for saving: the given name with the real extension. */
export const fileNameOf = (item) => `${String(item.name ?? '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'file'}.${item.extension}`;

/**
 * Opens a file Blob: in the tab opened synchronously by the click (preview) or as a download.
 * `fetchBlob` is the authenticated API call; no public or reusable file URL exists.
 */
export async function openBlob(fetchBlob, item, disposition) {
  const preview = disposition === 'inline' ? window.open('', '_blank') : null;
  try {
    const blob = await fetchBlob();
    const url = URL.createObjectURL(new Blob([blob], { type: item.mimeType }));
    if (preview) {
      preview.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = fileNameOf(item);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    preview?.close();
    throw error;
  }
}
