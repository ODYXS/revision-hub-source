import json, time, wave, subprocess, os, sys
from piper import PiperVoice, SynthesisConfig
S = os.path.dirname(os.path.abspath(__file__))
FF = os.environ.get("FFMPEG", "ffmpeg")   # path to ffmpeg (needs libopus)
speech = json.load(open(os.environ.get('SPEECH') or os.path.join(S, 'speech.json'), encoding='utf-8'))
VOICES = {  # language -> gender -> (model, speaker id)
    'en': {'homme': ('en_US-mike-medium.onnx', 0), 'femme': ('en_US-ljspeech-high.onnx', 0)},
    'fr': {'homme': ('fr_FR-upmc-medium.onnx', 1), 'femme': ('fr_FR-upmc-medium.onnx', 0)},
}
only = sys.argv[1:]  # optional filter like "fr" or "pol"
log = open(os.path.join(S, 'gen.log'), 'a', encoding='utf-8')
def say(msg): print(msg, flush=True); log.write(msg + '\n'); log.flush()
loaded = {}
def voice(name):
    if name not in loaded: loaded[name] = PiperVoice.load(os.path.join(S, name), config_path=os.path.join(S, name + '.json'))
    return loaded[name]
SILENCE = b'\x00\x00' * 11025   # 0.5 s of silence at 22050 Hz, mono, 16-bit (resampled below if the model differs)
total_audio = 0.0; total_time = 0.0
for course in [c for c in ['macro', 'pol', 'fa'] if c in speech]:
    for lang in ['en', 'fr']:
        for gender, (model, sid) in VOICES[lang].items():
            tag = f'{course}/{lang}/{gender}'
            if only and not any(o in (course, lang, gender) for o in only): continue
            v = voice(model); rate = v.config.sample_rate; sil = b'\x00\x00' * (rate // 2)
            cfg = SynthesisConfig(speaker_id=sid) if v.config.num_speakers > 1 else None
            outdir = os.path.join(S, 'out', course, lang, gender); os.makedirs(outdir, exist_ok=True)
            for ch in speech[course]:
                t0 = time.time(); audio_bytes = bytearray(); dur = 0.0
                for block in ch[lang]:
                    for chunk in v.synthesize(block, syn_config=cfg):
                        audio_bytes += chunk.audio_int16_bytes; dur += len(chunk.audio_int16_bytes) / 2 / rate
                    audio_bytes += sil; dur += 0.5
                wav = os.path.join(outdir, ch['id'] + '.wav'); opus = os.path.join(outdir, ch['id'] + '.opus')
                with wave.open(wav, 'wb') as wf: wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(rate); wf.writeframes(bytes(audio_bytes))
                subprocess.run([FF, '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libopus', '-b:a', '24k', '-ac', '1', opus], check=True)
                os.remove(wav)
                el = time.time() - t0; total_audio += dur; total_time += el
                say(f'{tag} {ch["id"]}: audio {dur/60:.1f} min, synth {el/60:.1f} min, opus {os.path.getsize(opus)/1e6:.2f} MB')
say(f'DONE audio {total_audio/60:.1f} min, synth {total_time/60:.1f} min')
