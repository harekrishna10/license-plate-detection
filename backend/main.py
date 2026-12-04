import csv
import os
import re
import shutil
import threading
import uuid
from pathlib import Path

import cv2
import easyocr
import numpy as np
import pandas as pd
import torch
from fastapi import BackgroundTasks, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from ultralytics import YOLO


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "license_plate_best.pt"
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = DATA_DIR / "uploads"
RESULT_DIR = DATA_DIR / "results"
for folder in (UPLOAD_DIR, RESULT_DIR):
    folder.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="PlateVision API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEVICE = 0 if torch.cuda.is_available() else "cpu"
model = YOLO(str(MODEL_PATH))
reader = easyocr.Reader(["en"], gpu=torch.cuda.is_available())

jobs: dict[str, dict] = {}


def clean_plate_text(text: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", text.upper())


def read_plate(crop: np.ndarray) -> tuple[str, float]:
    if crop is None or crop.size == 0:
        return "", 0.0

    crop = cv2.resize(crop, None, fx=5, fy=5, interpolation=cv2.INTER_CUBIC)
    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    gray = clahe.apply(gray)
    gray = cv2.GaussianBlur(gray, (3, 3), 0)

    results_gray = reader.readtext(
        gray, detail=1, paragraph=False,
        allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    )
    threshold = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    results_threshold = reader.readtext(
        threshold, detail=1, paragraph=False,
        allowlist="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    )
    all_results = results_gray + results_threshold
    if not all_results:
        return "", 0.0

    best = max(all_results, key=lambda item: item[2])
    text = clean_plate_text(best[1])
    return text, float(best[2])


def save_csv(records: list[dict], path: Path) -> int:
    """Save unique plate strings for a clean user-facing CSV."""
    unique = {}
    for record in records:
        plate = record["plate_name"]
        if plate and plate not in unique:
            unique[plate] = record

    rows = [
        {
            "license_plate": plate,
            "first_frame": item["frame"],
            "first_timestamp_seconds": item["time_seconds"],
            "yolo_confidence": item["yolo_confidence"],
            "ocr_confidence": item["ocr_confidence"],
        }
        for plate, item in unique.items()
    ]
    pd.DataFrame(rows).to_csv(path, index=False)
    return len(rows)


def annotate_image(image: np.ndarray) -> tuple[np.ndarray, list[dict]]:
    records = []
    results = model.predict(image, conf=0.40, device=DEVICE, verbose=False)
    for result in results:
        for box in result.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
            padding = 5
            x1 = max(0, x1 - padding)
            y1 = max(0, y1 - padding)
            x2 = min(image.shape[1], x2 + padding)
            y2 = min(image.shape[0], y2 + padding)
            yolo_conf = float(box.conf[0])
            crop = image[y1:y2, x1:x2]
            plate_text, ocr_conf = read_plate(crop)

            cv2.rectangle(image, (x1, y1), (x2, y2), (0, 230, 118), 2)
            label = f"{plate_text}  OCR {ocr_conf:.2f}" if plate_text else f"Plate {yolo_conf:.2f}"
            cv2.rectangle(image, (x1, max(0, y1 - 30)), (min(image.shape[1], x1 + max(150, len(label) * 11)), y1), (0, 230, 118), -1)
            cv2.putText(image, label, (x1 + 5, max(20, y1 - 9)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (10, 20, 20), 2)

            records.append({
                "frame": 0,
                "time_seconds": 0.0,
                "plate_name": plate_text,
                "yolo_confidence": round(yolo_conf, 3),
                "ocr_confidence": round(ocr_conf, 3),
                "ocr_status": "READ" if plate_text else "NOT_READ",
            })
    return image, records


def process_image(job_id: str, input_path: Path):
    try:
        print(f"[IMAGE] Starting job: {job_id}")
        print(f"[IMAGE] Input: {input_path}")

        jobs[job_id]["status"] = "processing"
        jobs[job_id]["progress"] = 10

        image = cv2.imread(str(input_path))

        if image is None:
            raise RuntimeError(
                f"Could not read the uploaded image: {input_path}"
            )

        print(
            f"[IMAGE] Image loaded: "
            f"{image.shape[1]}x{image.shape[0]}"
        )

        jobs[job_id]["progress"] = 30

        print("[IMAGE] Running YOLO detection...")

        annotated, records = annotate_image(image.copy())

        print(
            f"[IMAGE] YOLO/OCR finished. "
            f"Detections: {len(records)}"
        )

        jobs[job_id]["progress"] = 80

        output_image = RESULT_DIR / f"{job_id}_detected.jpg"
        csv_path = RESULT_DIR / f"{job_id}_plates.csv"

        success = cv2.imwrite(
            str(output_image),
            annotated
        )

        if not success:
            raise RuntimeError(
                "OpenCV could not save the processed image."
            )

        print(
            f"[IMAGE] Saved result: {output_image}"
        )

        unique_count = save_csv(
            records,
            csv_path
        )

        print(
            f"[IMAGE] Saved CSV: {csv_path}"
        )

        jobs[job_id].update({
            "status": "completed",
            "progress": 100,
            "output_image": output_image.name,
            "csv": csv_path.name,
            "records": records,
            "detections": len(records),
            "unique_plates": unique_count,
            "ocr_reads": sum(
                1
                for record in records
                if record.get("plate_name")
            ),
        })

        print(
            f"[IMAGE] Job completed successfully: {job_id}"
        )

    except Exception as exc:
        print(
            f"[IMAGE ERROR] Job {job_id} failed:"
        )
        print(str(exc))

        jobs[job_id].update({
            "status": "failed",
            "progress": 0,
            "error": str(exc),
        })


def process_video(job_id: str, input_path: Path):
    cap = None
    writer = None
    try:
        jobs[job_id]["status"] = "processing"
        cap = cv2.VideoCapture(str(input_path))
        if not cap.isOpened():
            raise RuntimeError("Could not open the uploaded video.")

        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = cap.get(cv2.CAP_PROP_FPS) or 25
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if width <= 0 or height <= 0:
            raise RuntimeError("The uploaded video has invalid dimensions.")

        output_video = RESULT_DIR / f"{job_id}_detected.mp4"
        csv_path = RESULT_DIR / f"{job_id}_plates.csv"
        writer = cv2.VideoWriter(
            str(output_video),
            cv2.VideoWriter_fourcc(*"mp4v"),
            fps,
            (width, height),
        )
        if not writer.isOpened():
            raise RuntimeError("Could not create the processed video.")

        records = []
        frame_number = 0
        while True:
            ok, frame = cap.read()
            if not ok:
                break

            results = model.predict(frame, conf=0.40, device=DEVICE, verbose=False)
            for result in results:
                for box in result.boxes:
                    x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                    padding = 5
                    x1 = max(0, x1 - padding)
                    y1 = max(0, y1 - padding)
                    x2 = min(frame.shape[1], x2 + padding)
                    y2 = min(frame.shape[0], y2 + padding)
                    yolo_conf = float(box.conf[0])
                    crop = frame[y1:y2, x1:x2]
                    plate_text, ocr_conf = read_plate(crop)

                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 230, 118), 2)
                    label = f"{plate_text}  OCR {ocr_conf:.2f}" if plate_text else f"License Plate {yolo_conf:.2f}"
                    cv2.rectangle(frame, (x1, max(0, y1 - 30)), (min(frame.shape[1], x1 + max(160, len(label) * 11)), y1), (0, 230, 118), -1)
                    cv2.putText(frame, label, (x1 + 5, max(20, y1 - 9)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (10, 20, 20), 2)

                    records.append({
                        "frame": frame_number,
                        "time_seconds": round(frame_number / fps, 2),
                        "plate_name": plate_text,
                        "yolo_confidence": round(yolo_conf, 3),
                        "ocr_confidence": round(ocr_conf, 3),
                        "ocr_status": "READ" if plate_text else "NOT_READ",
                    })

            writer.write(frame)
            frame_number += 1
            progress = int((frame_number / total_frames) * 100) if total_frames else 0
            jobs[job_id]["progress"] = min(progress, 99)
            jobs[job_id]["frames_processed"] = frame_number
            jobs[job_id]["total_frames"] = total_frames
            jobs[job_id]["detections"] = len(records)

        unique_count = save_csv(records, csv_path)
        jobs[job_id].update({
            "status": "completed",
            "progress": 100,
            "output_video": output_video.name,
            "csv": csv_path.name,
            "records": records,
            "detections": len(records),
            "unique_plates": unique_count,
            "frames_processed": frame_number,
            "total_frames": total_frames,
        })
    except Exception as exc:
        jobs[job_id].update({"status": "failed", "error": str(exc)})
    finally:
        if cap is not None:
            cap.release()
        if writer is not None:
            writer.release()
        try:
            input_path.unlink(missing_ok=True)
        except Exception:
            pass


@app.get("/api/health")
def health():
    return {"status": "ok", "device": "GPU" if DEVICE == 0 else "CPU"}


@app.post("/api/detect/image")
async def detect_image(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    allowed = {"image/jpeg", "image/png", "image/webp", "image/bmp"}
    if file.content_type not in allowed:
        raise HTTPException(status_code=400, detail="Please upload JPG, PNG, WEBP, or BMP image.")
    job_id = uuid.uuid4().hex
    suffix = Path(file.filename or "image.jpg").suffix.lower() or ".jpg"
    input_path = UPLOAD_DIR / f"{job_id}{suffix}"
    with input_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    jobs[job_id] = {"status": "queued", "progress": 0, "type": "image"}
    background_tasks.add_task(process_image, job_id, input_path)
    return {"job_id": job_id}


@app.post("/api/detect/video")
async def detect_video(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    allowed = {"video/mp4", "video/avi", "video/x-msvideo", "video/quicktime", "video/webm", "video/mkv"}
    if file.content_type not in allowed and not (file.filename or "").lower().endswith((".mp4", ".avi", ".mov", ".mkv", ".webm")):
        raise HTTPException(status_code=400, detail="Please upload MP4, AVI, MOV, MKV, or WEBM video.")
    job_id = uuid.uuid4().hex
    suffix = Path(file.filename or "video.mp4").suffix.lower() or ".mp4"
    input_path = UPLOAD_DIR / f"{job_id}{suffix}"
    with input_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    jobs[job_id] = {"status": "queued", "progress": 0, "type": "video"}
    background_tasks.add_task(process_video, job_id, input_path)
    return {"job_id": job_id}


@app.get("/api/jobs/{job_id}")
def job_status(job_id: str):
    job = jobs.get(job_id)

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found."
        )

    response = {
        k: v
        for k, v in job.items()
        if k != "records"
    }

    if job.get("status") == "completed":

        records = job.get("records", [])

        # Number of detections where OCR successfully
        # extracted readable plate text.
        ocr_reads = sum(
            1
            for record in records
            if record.get("plate_name")
        )

        # Unique successfully recognized plates.
        plates = sorted({
            record["plate_name"]
            for record in records
            if record.get("plate_name")
        })

        response["ocr_reads"] = ocr_reads
        response["plates"] = plates
        response["preview_url"] = (
            f"/api/files/"
            f"{job.get('output_image') or job.get('output_video')}"
        )
        response["csv_url"] = (
            f"/api/files/{job['csv']}"
        )

    return response


@app.get("/api/files/{filename}")
def get_file(filename: str):
    path = RESULT_DIR / Path(filename).name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Result file not found.")
    media = "application/octet-stream"
    if path.suffix == ".jpg": media = "image/jpeg"
    elif path.suffix == ".mp4": media = "video/mp4"
    elif path.suffix == ".csv": media = "text/csv"
    return FileResponse(path, media_type=media, filename=path.name)
    