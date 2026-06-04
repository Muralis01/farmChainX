# FarmChainX AI (FastAPI)

FastAPI service for FarmChainX AI endpoints, including fruit freshness detection.

## Quick start

1. Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

3. Run the app:

```powershell
uvicorn main:app --reload --port 8000
```

## Endpoints

- `GET /health` - health check
- `GET /freshness/classes` - classes supported by the active `best.pt`
- `POST /freshness/predict` - fruit freshness detection. Send the image bytes as the request body with an image content type.

## Train with the Kaggle food freshness dataset

The requested dataset is large, about 5.89 GB:

```powershell
python train_food_freshness.py --epochs 20
```

For a quick smoke test, limit the images per class:

```powershell
python train_food_freshness.py --epochs 1 --max-per-class 25
```

The script downloads `ulnnproject/food-freshness-dataset` with KaggleHub, prepares train/validation folders, trains an Ultralytics classification model, backs up the old `best.pt` to `best.previous.pt`, and installs the new trained model as `best.pt`.
