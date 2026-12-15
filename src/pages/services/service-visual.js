
/** True when ServiceVisual renders an image (containers drop their tinted icon background). */
export const usesImage = (node) => node.visualType === 'image' && Boolean(node.imageUrl);
