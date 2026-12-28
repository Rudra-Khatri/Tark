#!/usr/bin/env python3
"""Generate warm, organic acoustic UI foley & marimba sounds for Tark.

Uses modal wooden-bar/kalimba synthesis, soft felt-mallet impulses,
early-reflection wooden room convolution, gentle low-pass warmth, and
soft analog saturation — no raw oscillator beeps.
"""
import os
import subprocess
import tempfile
import wave
import numpy as np

SR = 44100
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "sfx")


def make_room_ir(duration=0.38, decay=11.0, seed=42):
    rng = np.random.default_rng(seed)
    n = int(SR * duration)
    t = np.arange(n) / SR
    ir = np.zeros(n, dtype=np.float64)
    # Direct path + subtle wooden desk early reflections
    ir[0] = 1.0
    for ms, gain in [(6.5, 0.22), (12.8, 0.16), (19.4, 0.11), (28.5, 0.08), (41.0, 0.05)]:
        idx = int(SR * ms / 1000.0)
        if idx < n:
            ir[idx] += gain
    # Warm diffuse tail (low-passed noise)
    tail = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(tail)
    spec *= np.exp(-freqs / 2400.0)
    tail = np.fft.irfft(spec, n)
    tail = tail / (np.max(np.abs(tail)) + 1e-9)
    env = np.exp(-decay * t) * (1.0 - np.exp(-t / 0.008))
    ir += tail * env * 0.14
    return ir


ROOM_IR = make_room_ir()


def convolve_room(x, wet=0.22):
    if wet <= 0:
        return x
    n = len(x) + len(ROOM_IR) - 1
    nfft = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ROOM_IR, nfft), nfft)[: len(x)]
    return (1.0 - wet) * x + wet * y


def lowpass(x, cutoff_hz=4200.0, slope=2.0):
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    filt = 1.0 / np.sqrt(1.0 + (freqs / cutoff_hz) ** (2.0 * slope))
    return np.fft.irfft(spec * filt, n)


def soft_clip(x, drive=1.25):
    return np.tanh(x * drive) / np.tanh(drive)


def normalize(x, peak=0.82):
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 1e-9 else x


def marimba_note(freq, dur=0.55, vel=1.0, warmth=3400.0, seed=1):
    """Modal rosewood marimba + soft felt mallet transient."""
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Smooth pitch drop of a real struck bar (very subtle 0.6%)
    f_inst = freq * (1.0 + 0.006 * np.exp(-t / 0.012))
    phase = 2.0 * np.pi * np.cumsum(f_inst) / SR

    # Rosewood bar partials: fundamental, soft octave shimmer, 4th harmonic (~3.98), woody upper (~9.15)
    body = (
        1.00 * np.sin(phase) * np.exp(-t * 6.2)
        + 0.24 * np.sin(2.0015 * phase + 0.3) * np.exp(-t * 9.5)
        + 0.14 * np.sin(3.98 * phase + 0.8) * np.exp(-t * 19.0)
        + 0.04 * np.sin(9.15 * phase + 1.2) * np.exp(-t * 42.0)
    )
    # Soft felt-mallet thud
    mallet_len = min(n, int(SR * 0.022))
    mt = np.arange(mallet_len) / SR
    noise = rng.standard_normal(mallet_len)
    mallet = lowpass(noise, cutoff_hz=1500.0)
    mallet *= np.sin(np.pi * mt / (mallet_len / SR)) ** 2 * np.exp(-mt * 140.0)
    mallet_full = np.zeros(n)
    mallet_full[:mallet_len] = mallet * 0.32

    # Tiny smooth attack envelope (3.5 ms) so zero click
    attack = 1.0 - np.exp(-t / 0.0032)
    fade_out = np.clip((dur - t) / 0.035, 0.0, 1.0)
    sig = (body * attack + mallet_full) * fade_out * vel
    return lowpass(sig, cutoff_hz=warmth)


def bell_tine(freq, dur=0.75, vel=1.0, seed=7):
    """Warm Rhodes-like tine / soft glass celesta overtone."""
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    p1 = 2.0 * np.pi * freq * t
    sig = (
        1.00 * np.sin(p1) * np.exp(-t * 3.8)
        + 0.28 * np.sin(2.0 * p1 + 0.2) * np.exp(-t * 6.4)
        + 0.11 * np.sin(3.004 * p1 + 0.5) * np.exp(-t * 10.5)
        + 0.045 * np.sin(5.42 * p1 + 0.9) * np.exp(-t * 18.0)
    )
    # Very gentle vibrato-free attack bloom
    attack = 1.0 - np.exp(-t / 0.0045)
    # Subtle soft finger brush
    brush_n = min(n, int(SR * 0.012))
    brush = lowpass(rng.standard_normal(brush_n), 2800.0) * np.hanning(brush_n) * 0.08
    sig[:brush_n] += brush
    fade_out = np.clip((dur - t) / 0.06, 0.0, 1.0)
    return lowpass(sig * attack * fade_out * vel, cutoff_hz=5200.0)


def wood_click(freq=540.0, dur=0.055, vel=0.9, seed=11):
    """Tactile mechanical/wooden switch tap (no harsh digital snap)."""
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = freq * (1.0 + 0.45 * np.exp(-t / 0.0028))
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    shell = (
        np.sin(ph) * np.exp(-t * 115.0)
        + 0.35 * np.sin(2.38 * ph + 0.4) * np.exp(-t * 195.0)
    )
    imp_n = min(n, int(SR * 0.006))
    imp = lowpass(rng.standard_normal(imp_n), 2200.0) * np.hanning(imp_n) * 0.55
    shell[:imp_n] += imp
    env = (1.0 - np.exp(-t / 0.0012)) * np.clip((dur - t) / 0.012, 0.0, 1.0)
    return lowpass(shell * env * vel, cutoff_hz=3100.0)


def place(buf, sig, start_s=0.0, gain=1.0):
    i = int(round(start_s * SR))
    if i < 0:
        return
    end = min(len(buf), i + len(sig))
    if end > i:
        buf[i:end] += sig[: end - i] * gain


def save_mp3(path, x, peak=0.82):
    x = normalize(soft_clip(x, 1.18), peak=peak)
    pcm = np.clip(x * 32767.0, -32768, 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav_path = tmp.name
    try:
        with wave.open(wav_path, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                wav_path,
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "64k",
                "-ac",
                "1",
                "-ar",
                "44100",
                path,
            ],
            check=True,
        )
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


def build_all():
    os.makedirs(OUT_DIR, exist_ok=True)
    sounds = {}

    # 1. Soft muted wooden key tap (tabs, nav, gentle buttons)
    b = np.zeros(int(SR * 0.075))
    place(b, wood_click(430, 0.055, 0.9, seed=1), 0.0, 1.0)
    place(b, wood_click(210, 0.05, 0.45, seed=2), 0.002, 1.0)
    sounds["tap"] = (convolve_room(b, 0.09), 0.44)

    # 2. Tactile ceramic pick (Doubt/Trust, pipeline step, confidence)
    b = np.zeros(int(SR * 0.14))
    place(b, wood_click(620, 0.045, 0.72, seed=3), 0.0, 0.85)
    place(b, marimba_note(523.25, 0.12, 0.55, warmth=2800, seed=4), 0.004, 0.75)
    sounds["select"] = (convolve_room(b, 0.16), 0.52)

    # 3. Confident submit press (warm upward wood fifth)
    b = np.zeros(int(SR * 0.24))
    place(b, wood_click(520, 0.04, 0.5, seed=5), 0.0, 0.7)
    place(b, marimba_note(392.00, 0.16, 0.7, warmth=3000, seed=6), 0.0, 0.75)
    place(b, marimba_note(587.33, 0.19, 0.85, warmth=3600, seed=7), 0.055, 0.85)
    sounds["submit"] = (convolve_room(b, 0.20), 0.64)

    # 4. Hint reveal (delicate celesta double sparkle)
    b = np.zeros(int(SR * 0.58))
    place(b, bell_tine(659.25, 0.44, 0.68, seed=8), 0.0, 0.75)     # E5
    place(b, bell_tine(987.77, 0.48, 0.58, seed=9), 0.068, 0.70)   # B5
    sounds["hint"] = (convolve_room(b, 0.30), 0.66)

    # 5. Correct (lush warm marimba major-9th lift — pitch shifted subtly by combo in sfx.ts)
    b = np.zeros(int(SR * 0.68))
    place(b, marimba_note(523.25, 0.46, 0.88, warmth=3600, seed=10), 0.0, 0.85)   # C5
    place(b, marimba_note(659.25, 0.50, 0.92, warmth=4000, seed=11), 0.075, 0.90) # E5
    place(b, bell_tine(783.99, 0.56, 0.58, seed=12), 0.135, 0.68)                 # G5
    place(b, bell_tine(1046.50, 0.50, 0.34, seed=13), 0.145, 0.52)                # C6 soft shimmer
    sounds["correct"] = (convolve_room(b, 0.28), 0.82)

    # 6. Wrong / revisit (gentle encouraging low wood interval, never harsh buzzer)
    b = np.zeros(int(SR * 0.42))
    place(b, marimba_note(293.66, 0.26, 0.85, warmth=1900, seed=14), 0.0, 0.88)   # D4
    place(b, marimba_note(246.94, 0.30, 0.82, warmth=1650, seed=15), 0.115, 0.82) # B3
    sounds["wrong"] = (convolve_room(b, 0.22), 0.62)

    # 7. Streak milestone (3x+ ascending pentatonic kalimba bloom)
    b = np.zeros(int(SR * 0.72))
    for i, f in enumerate([587.33, 739.99, 880.00, 1174.66]): # D5 F#5 A5 D6
        place(b, marimba_note(f, 0.42, 0.72 + i * 0.06, warmth=4200, seed=20 + i), i * 0.058, 0.78)
        place(b, bell_tine(f, 0.46, 0.34, seed=30 + i), i * 0.058 + 0.008, 0.45)
    sounds["streak"] = (convolve_room(b, 0.30), 0.78)

    # 8. Lesson / report complete (warm acoustic resolution chord)
    b = np.zeros(int(SR * 1.15))
    notes = [(392.00, 0.0, 0.72), (493.88, 0.09, 0.76), (587.33, 0.18, 0.80), (783.99, 0.27, 0.88), (987.77, 0.36, 0.64)]
    for idx, (f, st, v) in enumerate(notes):
        place(b, marimba_note(f, 0.68, v, warmth=3900, seed=40 + idx), st, 0.65)
        place(b, bell_tine(f, 0.75, v * 0.42, seed=50 + idx), st + 0.01, 0.55)
    sounds["complete"] = (convolve_room(b, 0.34), 0.84)

    # 9. Listen cue (whisper-soft single harmonic chime before voice plays)
    b = np.zeros(int(SR * 0.28))
    place(b, bell_tine(783.99, 0.25, 0.5, seed=60), 0.0, 0.72)
    sounds["listen"] = (convolve_room(b, 0.24), 0.42)

    total = 0
    for name, (audio, peak) in sounds.items():
        path = os.path.join(OUT_DIR, f"{name}.mp3")
        save_mp3(path, audio, peak=peak)
        sz = os.path.getsize(path)
        total += sz
        print(f"  {name}.mp3: {sz:,} bytes ({len(audio)/SR*1000:.0f} ms)")
    print(f"Total: {total:,} bytes ({total/1024:.1f} KB)")


if __name__ == "__main__":
    build_all()
