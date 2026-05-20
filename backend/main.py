from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import random
import time
import json
from pathlib import Path

# --- CONFIG ---
USE_TENSORFLOW = True
MODEL_PATH = Path("leaf_model_v2.keras")
LABEL_MAP_PATH = Path("label_map.json")

# Friendly mapping from training class keys -> display names
FRIENDLY_NAME_MAP = {
    "bacterial_blight": "Bacterial Leaf Blight",
    "blast": "Leaf Blast",
    "healthy": "Healthy",
    "tungro_virus": "Tungro Virus",
}

# Default order of classes (used if no label_map.json)
CLASS_KEYS = ["bacterial_blight", "blast", "healthy", "tungro_virus"]

# Friendly names list (will be updated if label_map.json changes CLASS_KEYS)
CLASS_NAMES_FRIENDLY = [FRIENDLY_NAME_MAP[k] for k in CLASS_KEYS]

model = None

# --- TENSORFLOW / KERAS INITIALIZATION ---
if USE_TENSORFLOW:
    try:
        import tensorflow as tf
        import numpy as np
        import keras  # Keras 3
        from PIL import Image
        import io

        # Load label_map.json if available (recommended)
        if LABEL_MAP_PATH.exists():
            with open(LABEL_MAP_PATH, "r") as f:
                label_map = json.load(f)  # { "0": "bacterial_blight", ... } or {0: ...}

            # Normalize keys to int and sort by index
            CLASS_KEYS = [
                label_map[str(i)] if str(i) in label_map else label_map[i]
                for i in sorted(map(int, label_map.keys()))
            ]
            print("✅ Loaded label_map.json:", CLASS_KEYS)
        else:
            # Fallback: use default fixed order
            CLASS_KEYS = ["bacterial_blight", "blast", "healthy", "tungro_virus"]
            print("⚠️ label_map.json not found. Using default CLASS_KEYS:", CLASS_KEYS)

        # Recompute friendly names based on final CLASS_KEYS
        CLASS_NAMES_FRIENDLY = [FRIENDLY_NAME_MAP.get(k, k) for k in CLASS_KEYS]

        # Load the Keras 3 model
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model file not found at {MODEL_PATH}")

        model = keras.models.load_model(MODEL_PATH)
        print(f"✅ Keras model loaded from '{MODEL_PATH}'")

    except Exception as e:
        print(f"⚠️ TensorFlow/Keras initialization failed: {e}")
        print("➡️ Falling back to simulation mode.")
        USE_TENSORFLOW = False
        model = None

app = FastAPI()

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def apply_tta(image_bytes):
    """
    Test-Time Augmentation: return a batch of 5 augmented variants.
    Shape: (5, 224, 224, 3) — original + 4 augmentations.

    EfficientNet preprocessing is inside the model, so we only resize & cast.
    """
    from PIL import ImageEnhance

    img = Image.open(io.BytesIO(image_bytes)).convert("RGB").resize((224, 224))

    variants = [
        img,                                          # 1. original
        img.transpose(Image.FLIP_LEFT_RIGHT),         # 2. horizontal flip
        img.transpose(Image.FLIP_TOP_BOTTOM),         # 3. vertical flip
        img.rotate(15),                               # 4. slight rotation
        ImageEnhance.Brightness(img).enhance(1.25),   # 5. brighter
    ]

    batch = np.stack([np.array(v).astype("float32") for v in variants], axis=0)
    return batch  # (5, 224, 224, 3)


def raw_key_to_friendly(raw_key: str) -> str:
    return FRIENDLY_NAME_MAP.get(raw_key, raw_key)


@app.post("/scans/analyze")
async def analyze_scan(
    file: UploadFile = File(...),
    cropVariety: str = Form(None),
    notes: str = Form(None),
    language: str = Form("en"),
):
    print(f"📸 Received image: {file.filename} (Lang: {language})")

    # --- MODE A: REAL AI (with Test-Time Augmentation) ---
    if USE_TENSORFLOW and model is not None:
        try:
            image_bytes = await file.read()
            batch = apply_tta(image_bytes)  # (5, 224, 224, 3)

            import tensorflow as tf
            import numpy as np

            preds = model.predict(batch)                     # (5, num_classes)
            probs_all = tf.nn.softmax(preds).numpy()         # (5, num_classes)
            avg_probs = np.mean(probs_all, axis=0)           # (num_classes,) — averaged

            pred_idx = int(np.argmax(avg_probs))
            conf = float(np.max(avg_probs))

            if 0 <= pred_idx < len(CLASS_KEYS):
                raw_key = CLASS_KEYS[pred_idx]
                predicted_class_name = raw_key_to_friendly(raw_key)
            else:
                predicted_class_name = "Unknown"

            recommendation = get_recommendation(predicted_class_name, language)

            print(
                f"🧠 TTA Result (5 augments avg): idx={pred_idx}, "
                f"class={predicted_class_name}, conf={conf:.3f}"
            )

            return {
                "diagnosis": predicted_class_name,
                "confidence": conf,
                "recommendation": recommendation,
                "metadata": {"crop": cropVariety, "notes": notes},
            }

        except Exception as e:
            print(f"❌ Prediction Error: {e}")
            # Fall through to simulation

    # --- MODE B: SIMULATION ---
    time.sleep(1.5)  # Simulate processing delay
    predicted_class_name = random.choice(CLASS_NAMES_FRIENDLY)
    confidence = round(random.uniform(0.80, 0.99), 2)
    recommendation = get_recommendation(predicted_class_name, language)

    print(f"🔹 Simulated Result: {predicted_class_name}")

    return {
        "diagnosis": predicted_class_name,
        "confidence": confidence,
        "recommendation": recommendation,
        "metadata": {"crop": cropVariety, "notes": notes},
    }


def get_recommendation(disease_name, lang):
    recs = {
        "Leaf Blast": {
            "en": "Avoid excessive nitrogen fertilizer. Maintain proper water level to suppress the disease.",
            "tl": "Iwasan ang sobrang pataba (Nitrogen). Panatilihin ang tamang lebel ng tubig.",
            "ceb": "Ayaw palabi sa abono (Nitrogen). Bantayi ang saktong tubig sa basakan.",
            "ilo": "Liklikan ti sobra a panag-abono (Nitrogen). Manteneren ti husto a lebel ti danum.",
        },
        "Bacterial Leaf Blight": {
            "en": "Drain the field to reduce humidity. Avoid nitrogen application during peak infection.",
            "tl": "Patuyuin ang bukid para mabawasan ang halumigmig. Huwag maglagay ng nitrogen.",
            "ceb": "Pahubasa ang tubig sa basakan. Ayaw pagbutang og nitrogen.",
            "ilo": "Pababaen ti danum tapno sa unay nabasa. Liklikan ti ag-abono ti nitrogen.",
        },
        "Tungro Virus": {
            "en": "Inspect for Green Leafhoppers. Remove infected plants immediately to stop spread.",
            "tl": "Bantayan ang Green Leafhoppers. Bunutin agad ang mga may sakit na tanim.",
            "ceb": "Bantayi ang Green Leafhoppers. Ibta dayon ang mga naay sakit.",
            "ilo": "Kitaen no adda Green Leafhoppers. Pargaen dagiti addaan sakit a mula.",
        },
        "Healthy": {
            "en": "Crop is healthy! Continue monitoring regular water and nutrient levels.",
            "tl": "Malusog ang palay! Ipagpatuloy ang tamang pag-aalaga.",
            "ceb": "Himsog ang humay! Ipadayon ang saktong pag-atiman.",
            "ilo": "Nasalun-at ti mula! Ituloy ti nasayaat a panangtaripato.",
        },
    }

    if disease_name in recs:
        return recs[disease_name].get(lang, recs[disease_name]["en"])

    return "Consult LGU for professional advice."


if __name__ == "__main__":
    print("🚀 Starting Farmer Aide Backend...")
    if USE_TENSORFLOW and model is not None:
        print("🧠 Mode: REAL AI (Keras .keras model enabled)")
    else:
        print("🧪 Mode: SIMULATION (TensorFlow Disabled)")

    uvicorn.run(app, host="127.0.0.1", port=8000)
