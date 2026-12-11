"""Background sounds for breathing and meditation (founder, 11 Dec 2026: "let users choose background music … forest,
sea, mountains, chirping birds, winds blowing"). Made in code like make-sounds.py, so there is nothing to license.
64-second seamless loops, mono, 44.1 kHz, AAC (.m4a). Run: python3 scripts/make-ambient.py"""
import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR, LEN = 44100, 64
N = SR * LEN
t = np.arange(N) / SR
rng = np.random.default_rng(11)

def loop_safe(x, fade=3.0):
    f = int(fade * SR); head, tail = x[:f].copy(), x[-f:].copy(); w = np.linspace(0, 1, f)
    x = x[:-f].copy(); x[:f] = head * w + tail * (1 - w); return x
def norm(x, peak=0.5): return x / (np.max(np.abs(x)) + 1e-9) * peak
def noise(kind='pink', n=N):
    w = rng.standard_normal(n)
    if kind == 'white': return w
    if kind == 'brown': b = np.cumsum(w); b -= np.convolve(b, np.ones(SR) / SR, 'same'); return b / np.std(b)
    f = np.fft.rfft(w); s = np.arange(len(f)); s[0] = 1; return np.fft.irfft(f / np.sqrt(s), n)
def lp(x, hz): return sosfilt(butter(4, hz, 'low', fs=SR, output='sos'), x)
def hp(x, hz): return sosfilt(butter(2, hz, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def slow(n=N, period=(6, 14)):
    """A slow random swell between 0 and 1."""
    k = int(LEN / np.mean(period)) + 2
    pts = rng.uniform(0, 1, k); xs = np.linspace(0, N, k)
    return np.interp(np.arange(n), xs, pts)

def chirp(f0, f1, dur, amp):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    return amp * np.sin(ph) * env * (1 + 0.3 * np.sin(2 * np.pi * 30 * tt))

def place(out, sig, at):
    s = int(at * SR) % N; e = s + len(sig)
    if e <= N: out[s:e] += sig
    else: out[s:] += sig[:N - s]; out[:e - N] += sig[N - s:]

def birdsong(density=0.6, base=(2600, 4200)):
    out = np.zeros(N)
    at = 0.3
    while at < LEN:
        f0 = rng.uniform(*base)
        for k in range(rng.integers(2, 6)):  # a short phrase of chirps
            place(out, chirp(f0 * rng.uniform(0.9, 1.15), f0 * rng.uniform(1.1, 1.5), rng.uniform(0.05, 0.14), rng.uniform(0.2, 0.5)), at)
            at += rng.uniform(0.09, 0.2)
        at += rng.exponential(1.6 / density)
    return out

def wind():
    w = noise('pink'); sw = slow(period=(5, 9))
    return lp(w, 900) * (0.25 + 0.75 * sw) + 0.25 * bp(noise('white'), 300, 1200) * sw

def stream():
    w = noise('white'); bub = bp(w, 600, 3500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.1 * t + np.sin(2 * np.pi * 0.7 * t))))
    return bub * 0.8 + 0.5 * lp(noise('brown'), 400)

def crickets():
    out = np.zeros(N)
    for f, rate, ph in [(4300, 3.2, 0), (4700, 2.6, 0.4), (3900, 3.8, 0.9)]:
        pulse = (np.sin(2 * np.pi * rate * t + ph) > 0.6).astype(float)
        trill = (np.sin(2 * np.pi * 45 * t) > 0).astype(float)
        out += 0.25 * np.sin(2 * np.pi * f * t) * lp(pulse * trill, 300)
    return out + 0.15 * lp(noise('brown'), 300)

def forest():
    return 0.6 * norm(wind(), 1) * 0.5 + norm(birdsong(0.35), 1) * 0.35 + 0.1 * lp(noise('brown'), 250)

def birds():
    return norm(birdsong(0.9, (2400, 5000)), 1) * 0.6 + 0.08 * lp(noise('pink'), 1500)

def save(name, x, peak=0.32):
    x = norm(loop_safe(x), peak)
    wav = f'/tmp/{name}.wav'; wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '64k', f'assets/sounds/{name}.m4a'], check=True)

if __name__ == '__main__':
    save('forest', forest()); save('birds', birds()); save('wind', wind()); save('stream', stream()); save('crickets', crickets(), 0.25)
    print('ok')
