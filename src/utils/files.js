/** File name for saving: the given name with the real extension. */
export const fileNameOf = (item) => `${String(item.name ?? '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'file'}.${item.extension}`;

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
