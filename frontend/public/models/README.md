# Models served by the app

The browser loads these files from this folder, so no model is fetched from a third party at run time.

| Folder | What it is | Source | Licence |
| --- | --- | --- | --- |
| `embeddings/` | all-MiniLM-L6-v2 sentence embeddings, 8 bit ONNX | [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) at revision `751bff3`, unchanged | Apache 2.0 |
| `emotions/head.json` | 28 GoEmotions logistic regressions over those embeddings | [SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx](https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx) at revision `2cc4559`, converted by `scripts/export_emotion_head.py` | MIT |
