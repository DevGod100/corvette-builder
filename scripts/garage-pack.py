# Turns the traced garage pictures into app files: python scripts/garage-pack.py <render folder> <day|night> <shell|props|hdr>
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, sys, numpy as np
G, T, W = sys.argv[1:4]
GAIN = {'day': 1.18, 'night': 0}
def gain():
    if GAIN[T]: return GAIN[T]
    h = cv2.imread(f'{G}/garage_{T}.hdr', cv2.IMREAD_UNCHANGED); return float(.21 / np.percentile(h.mean(2), 80))
g = gain()
if W == 'hdr':
    h = cv2.resize(cv2.imread(f'{G}/garage_{T}.hdr', cv2.IMREAD_UNCHANGED), (1024, 512), interpolation=cv2.INTER_AREA)[..., ::-1] * g
    m = h.max(2); e = np.where(m > 1e-32, np.floor(np.log2(np.maximum(m, 1e-32))) + 1, -128); o = np.zeros((512, 1024, 4), 'u1'); o[..., :3] = (h * (256 / 2.0 ** e)[..., None]).clip(0, 255); o[..., 3] = np.where(m > 1e-32, e + 128, 0)
    open(f'public/env/jerusalem_{T}.hdr', 'wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 512 +X 1024\n' + o.tobytes())
else:
    a = cv2.imread(f'{G}/{W}_{T}.exr', cv2.IMREAD_UNCHANGED); H, w = a.shape[:2]; out = np.zeros((H, w, 3), 'u1')
    for y in range(0, H, 256):
        x = a[y:y + 256, :, :3] * g; m = x.max(2, keepdims=True); q = np.where(m < .72, m, 1 - .0784 / (m - .44)); x = x * q / np.maximum(m, 1e-6)
        out[y:y + 256] = (np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-8) ** (1 / 2.4) - .055).clip(0, 1) * 255 + .5).astype('u1')
    cv2.imwrite(f'public/env/jerusalem_{T}{"" if W == "shell" else "_props"}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 84])
print(T, W, 'gain', round(g, 3))
