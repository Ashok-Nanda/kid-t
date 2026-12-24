/**
 * Reusable browser camera & media upload permission helpers for the Kid T Operations Panel.
 */
export async function requestCameraPermission(): Promise<{
  granted: boolean;
  error?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: false,
      error: 'Camera access is not supported in this browser.',
    };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    // Release stream immediately after confirming permission.
    stream.getTracks().forEach((track) => track.stop());
    return { granted: true };
  } catch (err) {
    return {
      granted: false,
      error:
        err instanceof Error
          ? err.message
          : 'Camera permission was denied by the browser.',
    };
  }
}

export const SUPPORTED_UPLOAD_ACCEPT = 'image/*,application/pdf';
