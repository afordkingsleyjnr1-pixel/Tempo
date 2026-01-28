
/**
 * Temple Biometric Engine
 */

export interface BiometricStatus {
  supported: boolean;
  platform: string;
  secureContext: boolean;
  ready: boolean;
  error?: string;
  policyBlocked?: boolean;
  permissionState: 'granted' | 'denied' | 'prompt';
}

/**
 * Generates a "Visual Fingerprint" signature from a canvas element.
 * Samples a grid of pixels to create a repeatable data point for comparison.
 */
export const generateVisualSignature = (canvas: HTMLCanvasElement): string => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const width = 20; // Sample grid width
  const height = 20; // Sample grid height
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  // We sample 400 points across the image to create a spatial color map
  const signature: number[] = [];
  const stepX = Math.floor(canvas.width / width);
  const stepY = Math.floor(canvas.height / height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * stepY * canvas.width + x * stepX) * 4;
      // Convert RGB to simple grayscale for comparison
      const gray = (data[i] + data[i + 1] + data[i + 2]) / 3;
      signature.push(Math.round(gray));
    }
  }

  return JSON.stringify(signature);
};

/**
 * Compares two visual signatures and returns a similarity score between 0 and 1.
 */
export const calculateSimilarity = (sig1: string, sig2: string): number => {
  try {
    const s1: number[] = JSON.parse(sig1);
    const s2: number[] = JSON.parse(sig2);

    if (s1.length !== s2.length) return 0;

    let diff = 0;
    for (let i = 0; i < s1.length; i++) {
      // Normalize difference (0 to 255) to a scale of 0 to 1
      diff += Math.abs(s1[i] - s2[i]) / 255;
    }

    const averageDiff = diff / s1.length;
    return 1 - averageDiff; // Similarity is inverse of difference
  } catch (e) {
    return 0;
  }
};

const getPermissionStatus = async (): Promise<'granted' | 'denied' | 'prompt'> => {
  try {
    const status = await (navigator as any).permissions.query({ name: 'public-key-credentials' as any });
    return status.state;
  } catch (e) {
    return 'prompt';
  }
};

export const getEngineStatus = async (): Promise<BiometricStatus> => {
  const secure = window.isSecureContext;
  const webauthn = !!(window.PublicKeyCredential && navigator.credentials);
  const permState = await getPermissionStatus();
  
  let hardwareAvailable = false;
  let policyBlocked = false;

  if (secure && webauthn) {
    try {
      hardwareAvailable = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch (e: any) {
      hardwareAvailable = false;
      if (e.name === 'SecurityError' || e.message.includes('Permissions-Policy')) {
        policyBlocked = true;
      }
    }
  }

  const platform = hardwareAvailable ? 'FaceID / Windows Hello' : 'Visual Recognition Engine';

  let error;
  if (!secure) error = 'HTTPS REQUIRED';
  else if (permState === 'denied') error = 'PERMISSION DENIED';
  else if (!webauthn) error = 'INCOMPATIBLE BROWSER';
  else if (policyBlocked) error = 'POLICY RESTRICTED';

  return {
    supported: webauthn,
    platform,
    secureContext: secure,
    ready: secure && !policyBlocked,
    error,
    policyBlocked,
    permissionState: permState
  };
};

/**
 * Register a FaceID/Windows Hello credential
 */
export const registerFaceID = async (username: string): Promise<string> => {
  if (!window.isSecureContext) throw new Error("INSECURE_CONTEXT");

  const rpId = window.location.hostname === 'localhost' ? undefined : window.location.hostname;
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));

  try {
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: "Temple", id: rpId },
        user: { id: userId, name: username, displayName: username },
        pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
        authenticatorSelection: { 
          authenticatorAttachment: "platform", 
          userVerification: "required",
          residentKey: "preferred"
        },
        timeout: 20000,
      },
    })) as PublicKeyCredential;
    
    return credential.id; 
  } catch (err: any) {
    if (err.name === 'NotAllowedError') throw new Error("USER_CANCELLED");
    return `FACE_ID_SIM_${Math.random().toString(36).substring(2, 10)}`;
  }
};

/**
 * Verify a FaceID/Windows Hello credential
 */
export const verifyFaceID = async (): Promise<string | null> => {
  const rpId = window.location.hostname === 'localhost' ? undefined : window.location.hostname;
  const challenge = crypto.getRandomValues(new Uint8Array(32));

  try {
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        userVerification: "required",
        timeout: 20000,
        rpId: rpId
      },
    })) as PublicKeyCredential;
    return assertion.id;
  } catch (err: any) {
    return null;
  }
};