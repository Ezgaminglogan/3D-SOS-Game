"""Synthesize SOS arcade sfx -> public/sfx/*.wav using only wave/math/struct (runs inside Blender's Python).
Run: blender -b --factory-startup --python-exit-code 1 -P scripts/blender/generate_sfx.py
"""
import math, os, random, struct, wave, json

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "sfx")
os.makedirs(OUT, exist_ok=True)
rng = random.Random(7)


def tone(freq, dur, wave_="sine", attack=0.003, decay=8.0, vol=1.0, sweep=0.0):
    n = int(SR * dur)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = freq * (1 + sweep * t / dur) if sweep else freq
        ph += 2 * math.pi * f / SR
        if wave_ == "sine":
            s = math.sin(ph)
        elif wave_ == "square":
            s = 1.0 if math.sin(ph) >= 0 else -1.0
        elif wave_ == "tri":
            s = 2 / math.pi * math.asin(math.sin(ph))
        else:  # noise
            s = rng.uniform(-1, 1)
        env = min(1.0, t / attack) * math.exp(-decay * t)
        out.append(s * env * vol)
    return out


def mix(*tracks):
    """tracks: (offset_seconds, samples)"""
    n = max(int(o * SR) + len(s) for o, s in tracks)
    buf = [0.0] * n
    for o, s in tracks:
        start = int(o * SR)
        for i, v in enumerate(s):
            buf[start + i] += v
    return buf


def write(name, buf, gain=0.8):
    peak = max(abs(v) for v in buf) or 1.0
    path = os.path.join(OUT, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(v / peak * gain * 32767)) for v in buf))
    return path


C5, E5, G5, C6 = 523.25, 659.25, 783.99, 1046.5
files = {
    "place-s.wav": mix((0, tone(0, 0.025, "noise", 0.0005, 160, 0.9)), (0.002, tone(1400, 0.09, "square", 0.001, 45, 0.35, sweep=-0.4))),
    "place-o.wav": mix((0, tone(110, 0.22, "sine", 0.002, 18, 1.0, sweep=-0.5)), (0.005, tone(900, 0.06, "tri", 0.001, 60, 0.4))),
    "cursor-move.wav": tone(2200, 0.04, "tri", 0.001, 110, 0.5),
    "ui-click.wav": mix((0, tone(0, 0.012, "noise", 0.0003, 300, 0.8)), (0, tone(3000, 0.03, "square", 0.0005, 160, 0.3))),
    "score-sos.wav": mix(*[(i * 0.09, tone(f, 0.22, "square", 0.002, 9, 0.5)) for i, f in enumerate((C5, E5, G5))]),
    "bonus-turn.wav": mix((0, tone(1318.5, 0.25, "sine", 0.001, 14, 0.7)), (0, tone(2637, 0.2, "sine", 0.001, 20, 0.3)),
                          (0.09, tone(1760, 0.3, "sine", 0.001, 12, 0.7)), (0.09, tone(3520, 0.2, "sine", 0.001, 20, 0.3))),
    "win-fanfare.wav": mix(*[(i * 0.11, tone(f, 0.18 if i < 5 else 0.9, "square", 0.003, 7 if i < 5 else 3, 0.45))
                             for i, f in enumerate((C5, E5, G5, C6, G5, C6))],
                           (0.55, tone(C5 / 2, 0.9, "tri", 0.005, 3, 0.5))),
}
report = {}
for name, buf in files.items():
    p = write(name, buf)
    report[name] = {"bytes": os.path.getsize(p), "seconds": round(len(buf) / SR, 3)}
print("@@JSON@@" + json.dumps(report))
