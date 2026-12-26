# Models served by the app

The browser loads these files from this folder, so no model is fetched from a third party at run time.

| Folder | What it is | Source | Licence |
| --- | --- | --- | --- |
| `sentiment/` | MiniLM-L6 fine tuned on TweetEval sentiment, 8 bit ONNX, with its measured `metrics.json` | Built by the scripts in `training/` | Apache 2.0, as the base model |
| `embeddings/` | all-MiniLM-L6-v2 sentence embeddings, 8 bit ONNX | [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) at revision `751bff3`, unchanged | Apache 2.0 |
| `emotions/head.json` | 28 GoEmotions logistic regressions over those embeddings | [SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx](https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx) at revision `2cc4559`, converted by `training/export_emotion_head.py` | MIT |
| `language/model.json` | Logistic regression that tells English from other languages, with its measured results beside it | Built by `training/train_language_model.py` from TweetEval and [MASSIVE](https://github.com/alexa/massive) (CC BY 4.0) | MIT |
| `labels/` | xtremedistil-l6-h256 zero shot classifier, weights stored as 16 bit | [MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33](https://huggingface.co/MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33) at revision `c07f66d`, converted by `training/export_label_model.py` | MIT |
