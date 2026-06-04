import os
import tempfile
from typing import Dict, List

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
YOLO_CONFIG_DIR = os.path.join(BASE_DIR, ".ultralytics")
os.makedirs(YOLO_CONFIG_DIR, exist_ok=True)
os.environ.setdefault("YOLO_CONFIG_DIR", YOLO_CONFIG_DIR)

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None


MODEL_PATH = os.path.join(BASE_DIR, "best.pt")
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp"}
DEFAULT_SUPPORTED_FOODS = ["Apple", "Banana", "Guava", "Lime", "Orange", "Pomegranate"]

app = FastAPI(title="FarmChainX AI", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_model = None


class Detection(BaseModel):
    label: str
    confidence: float


class FreshnessResponse(BaseModel):
    freshness: str
    freshness_level: str
    confidence: float
    quality_score: int
    detections: List[Detection]
    model_version: str
    supported_fruits: List[str]


def get_model():
    global _model
    if YOLO is None:
        raise HTTPException(
            status_code=503,
            detail="ultralytics is not installed. Run: pip install -r requirements.txt",
        )

    if not os.path.exists(MODEL_PATH):
        raise HTTPException(status_code=503, detail=f"Model file not found: {MODEL_PATH}")

    if _model is None:
        _model = YOLO(MODEL_PATH)
    return _model


def normalize_label(label: str) -> str:
    return label.replace("_", " ").replace("-", " ").strip()


def model_supported_foods() -> List[str]:
    try:
        names = get_model().names
    except Exception:
        return DEFAULT_SUPPORTED_FOODS

    if isinstance(names, dict):
        raw_labels = names.values()
    else:
        raw_labels = names

    foods = set()
    freshness_words = {"bad", "good", "fresh", "rotten", "stale", "spoiled", "medium"}
    for label in raw_labels:
        cleaned = normalize_label(str(label))
        parts = [
            part
            for part in cleaned.split()
            if part.lower() not in freshness_words and not any(ch.isdigit() for ch in part)
        ]
        if parts:
            foods.add(parts[0].capitalize())

    return sorted(foods) or DEFAULT_SUPPORTED_FOODS


def score_label(label: str, confidence: float) -> int:
    normalized = normalize_label(label).lower()

    if any(word in normalized for word in ["rotten", "spoiled", "bad", "unfresh", "stale"]):
        return max(5, round((1 - confidence) * 45))
    if any(word in normalized for word in ["overripe", "ripe old", "damaged"]):
        return max(35, round(55 + (1 - confidence) * 15))
    if any(word in normalized for word in ["fresh", "good", "healthy"]):
        return min(100, round(70 + confidence * 30))

    return round(confidence * 100)


def level_from_score(score: int) -> str:
    if score >= 80:
        return "Excellent"
    if score >= 60:
        return "Good"
    if score >= 40:
        return "Average"
    return "Poor"


def summarize_freshness(probs: Dict[str, float]) -> FreshnessResponse:
    if not probs:
        return FreshnessResponse(
            freshness="No fruit detected",
            freshness_level="Unknown",
            confidence=0,
            quality_score=0,
            detections=[],
            model_version="best.pt",
            supported_fruits=model_supported_foods(),
        )

    best_label, best_confidence = max(probs.items(), key=lambda item: item[1])
    score = score_label(best_label, best_confidence)
    detections = [
        Detection(label=normalize_label(label), confidence=round(confidence, 4))
        for label, confidence in sorted(probs.items(), key=lambda item: item[1], reverse=True)
    ]

    return FreshnessResponse(
        freshness=normalize_label(best_label),
        freshness_level=level_from_score(score),
        confidence=round(best_confidence, 4),
        quality_score=score,
        detections=detections,
        model_version="best.pt",
        supported_fruits=model_supported_foods(),
    )


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": _model is not None,
        "model_exists": os.path.exists(MODEL_PATH),
    }


@app.get("/freshness/classes")
def freshness_classes():
    return {"supported_fruits": model_supported_foods()}


@app.post("/freshness/predict", response_model=FreshnessResponse)
async def predict_freshness(request: Request):
    content_type = request.headers.get("content-type", "").split(";")[0]
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Upload a JPG, PNG, WEBP, or BMP image.")

    model = get_model()
    filename = request.headers.get("x-filename", "")
    suffix = os.path.splitext(filename)[1] or ".jpg"

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp:
        temp.write(await request.body())
        temp_path = temp.name

    try:
        results = model.predict(temp_path, verbose=False)
        probs: Dict[str, float] = {}

        if results and hasattr(results[0], "boxes") and results[0].boxes is not None:
            for box in results[0].boxes:
                cls = int(box.cls[0] if hasattr(box.cls, "__len__") else box.cls)
                confidence = float(box.conf[0] if hasattr(box.conf, "__len__") else box.conf)
                label = results[0].names.get(cls, str(cls))
                probs[label] = max(probs.get(label, 0), confidence)

        if not probs and results and hasattr(results[0], "probs") and results[0].probs is not None:
            names = results[0].names
            top_indexes = results[0].probs.top5
            top_confidences = results[0].probs.top5conf.tolist()
            for cls, confidence in zip(top_indexes, top_confidences):
                label = names.get(int(cls), str(cls)) if isinstance(names, dict) else names[int(cls)]
                probs[label] = float(confidence)

        return summarize_freshness(probs)
    finally:
        try:
            os.remove(temp_path)
        except OSError:
            pass
