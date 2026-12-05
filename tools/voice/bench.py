import time, wave, sys, json
from piper import PiperVoice
txt = open(sys.argv[1], encoding='utf-8').read()
v = PiperVoice.load(sys.argv[2], config_path=sys.argv[2] + '.json')
t0 = time.time(); total_audio = 0.0; n = 0
with wave.open(sys.argv[3], 'wb') as wf:
    first = None
    for chunk in v.synthesize(txt):
        if first is None: first = time.time() - t0
        if n == 0: wf.setnchannels(chunk.sample_channels); wf.setsampwidth(chunk.sample_width); wf.setframerate(chunk.sample_rate)
        wf.writeframes(chunk.audio_int16_bytes); n += 1; total_audio += chunk.sample_rate and len(chunk.audio_int16_bytes) / (chunk.sample_width * chunk.sample_channels * chunk.sample_rate)
elapsed = time.time() - t0
print(f'audio {total_audio:.1f}s  synth {elapsed:.1f}s  RTF {elapsed/total_audio:.3f}  first chunk {first:.2f}s')
