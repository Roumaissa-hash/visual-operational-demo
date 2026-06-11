from pathlib import Path
from uuid import uuid4

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from services.baseline_comparison import BaselineComparisonService

BASE_DIR = Path(__file__).resolve().parent
BASELINES_DIR = BASE_DIR / "baselines"
UPLOADS_DIR = BASE_DIR / "uploads"
OUTPUTS_DIR = BASE_DIR / "outputs"
DATA_DIR = BASE_DIR / "data"
BASELINE_PATH = BASELINES_DIR / "zone_102_baseline.jpg"
BASELINE_TEMP_PATH = BASELINES_DIR / "zone_102_baseline.tmp.jpg"
BASELINES_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Visual Operational Excellence YOLO Demo")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/baselines", StaticFiles(directory=BASELINES_DIR), name="baselines")
app.mount("/outputs", StaticFiles(directory=OUTPUTS_DIR), name="outputs")
comparison_service = BaselineComparisonService()


@app.get("/")
def root():
    return {"message": "Visual Operational Excellence YOLO Demo API is running"}


@app.post("/baseline")
async def save_baseline(request: Request, file: UploadFile = File(...)):
    try:
        baseline = await _read_uploaded_image(file)
        if not cv2.imwrite(str(BASELINE_TEMP_PATH), baseline):
            raise RuntimeError("Could not save the baseline image.")
        BASELINE_TEMP_PATH.replace(BASELINE_PATH)
    except HTTPException:
        raise
    except Exception as exc:
        BASELINE_TEMP_PATH.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Could not save the baseline image: {exc}",
        ) from exc
    finally:
        await file.close()
    return {
        "message": "Baseline saved successfully",
        "zone_id": "102",
        "baseline_url": str(request.url_for("baselines", path=BASELINE_PATH.name)),
    }


@app.get("/baseline")
def get_baseline(request: Request):
    exists = BASELINE_PATH.is_file()
    return {
        "exists": exists,
        "zone_id": "102",
        "baseline_url": (
            str(request.url_for("baselines", path=BASELINE_PATH.name))
            if exists
            else None
        ),
    }


@app.delete("/baseline")
def delete_baseline():
    BASELINE_PATH.unlink(missing_ok=True)
    BASELINE_TEMP_PATH.unlink(missing_ok=True)
    return {
        "message": "Baseline deleted successfully",
        "zone_id": "102",
    }


@app.post("/analyze")
async def analyze(image: UploadFile = File(...)):
    suffix = Path(image.filename or "upload.jpg").suffix.lower() or ".jpg"
    file_id = uuid4().hex
    upload_path = UPLOADS_DIR / f"{file_id}{suffix}"
    output_path = OUTPUTS_DIR / f"{file_id}_annotated.jpg"

    try:
        content = await _read_uploaded_content(image)
        upload_path.write_bytes(content)
        assessment = comparison_service.analyze(upload_path, output_path)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Operational rule analysis failed: {exc}",
        ) from exc
    finally:
        await image.close()

    return {
        "zone_id": "102",
        "zone_name": "Storage",
        "baseline_status": "Approved",
        "baseline_version": "v1.0",
        "baseline_rule": "Walkway must remain clear",
        "baseline_type": "Operational Rule Baseline",
        "governance_mode": "Demo Approved Baseline",
        **assessment,
        "annotated_image_url": f"/outputs/{output_path.name}",
        "message": (
            "Zone 102 matches the approved operational baseline."
            if assessment["deviation_type"] == "Clear Walkway"
            else "Deviation from approved operational baseline detected."
        ),
    }


async def _read_uploaded_content(image):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image file.")
    content = await image.read()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    return content


async def _read_uploaded_image(image):
    content = await _read_uploaded_content(image)
    encoded = cv2.imdecode(np.frombuffer(content, dtype=np.uint8), cv2.IMREAD_COLOR)
    if encoded is None:
        raise HTTPException(status_code=400, detail="The uploaded file is not readable.")
    return encoded
