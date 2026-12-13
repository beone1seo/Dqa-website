/** Submission key that makes a retried request safe (also outside secure contexts). */
export const newClientKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
