# Voice (Listen bar) generator

Makes the spoken Learn chapters of Macroeconomics and Political Science. Output: `course-audio/<course>/<lang>/<homme|femme>/<chapter>.opus`
(the build copies it to `public/audio/`). Runs on the author's computer; nothing here runs on the site.

Needs:
- Python with `piper-tts` (`pip install piper-tts`), in a virtualenv of your choice.
- Voice files from https://huggingface.co/rhasspy/piper-voices (`.onnx` and `.onnx.json`), put next to `gen.py`:
  `en_US-mike-medium` (CC0), `en_US-ljspeech-high` (public domain), `fr_FR-upmc-medium` (CC BY-SA 4.0).
- FFmpeg with libopus (`FFMPEG` env var holds its path if it is not on PATH).

Steps (the French text comes from the French dictionary, so build the site first):
1. `py build_site.py`
2. `node tools/voice/extract.mjs tools/voice/speech.json` : the speech text per chapter from `macro/site/m1_data.js`, `pol/site/p1_data.js`
   and `website/revision-hub/public/i18n/fr-*.json`; it lists any English line with no French line.
3. `py tools/voice/gen.py [macro|pol|en|fr|homme|femme]` : synthesises and encodes Opus into `tools/voice/out/` (copy into `course-audio/`).
   `bench.py <text> <model.onnx> <out.wav>` times one voice.

The `.onnx`, the `.wav` files, `speech.json`, `out/` and the virtualenv are not kept in the repo.
