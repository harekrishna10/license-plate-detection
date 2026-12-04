# 🚘 License Plate Detection & Recognition System

A full-stack **License Plate Detection and Recognition System** that detects vehicle license plates from **images and videos**, extracts the plate text using OCR, displays the results through a modern React web interface, and exports the detected license plate information to a CSV file.

The system combines **React + FastAPI + YOLO + EasyOCR + OpenCV** to provide an end-to-end license plate detection workflow.

---

## 📌 Project Overview

This project is designed to automatically:

1. Upload a vehicle image or video.
2. Detect license plates using a trained **YOLO** model.
3. Crop the detected license plate region.
4. Extract the license plate text using **EasyOCR**.
5. Draw the detected plate and recognized text on the input.
6. Display the processed result in the web application.
7. Export the detected license plate information to a **CSV file**.

The application provides a simple interface so users do not need to interact directly with the machine-learning model.

---

## ✨ Features

- 📷 **Image License Plate Detection**
- 🎥 **Video License Plate Detection**
- 🤖 YOLO-based license plate detection
- 🔎 EasyOCR-based license plate recognition
- 🖼️ Processed image preview
- 🎬 Processed video preview
- 📊 Detection statistics
- 📋 Extracted license plate list
- 📁 CSV result export
- ⚡ FastAPI REST API
- ⚛️ React frontend
- 📱 Responsive user interface
- 🔄 Background processing and job status tracking
- 🖥️ CPU/GPU support
- 🎨 Modern professional dashboard

---

# 🏗️ System Architecture

![System Architecture](./system_architecture.jpg)

---

# 🔄 How the System Works

## 1. Upload

The user selects either:

- Image analysis
- Video analysis

The React frontend sends the selected file to the FastAPI backend.

---

## 2. FastAPI Receives the File

FastAPI provides separate endpoints for image and video processing:

```text
POST /api/detect/image
POST /api/detect/video
```

The uploaded file is temporarily stored in the backend.

---

## 3. YOLO Detects License Plates

The trained YOLO model:

```text
models/license_plate_best.pt
```

is used to locate license plates in the image or video frames.

For every detected plate, the system obtains:

- Bounding box
- YOLO confidence
- Plate image region

---

## 4. EasyOCR Reads the Plate

The detected license plate region is processed using **EasyOCR**.

The system performs image preprocessing before OCR, including:

- Resizing
- Grayscale conversion
- CLAHE enhancement
- Gaussian blur
- Thresholding

The OCR result is cleaned and converted to uppercase alphanumeric text.

Example:

```text
Detected plate:
BA 12 PA 3456

OCR result:
BA12PA3456
```

---

## 5. Result Annotation

The system draws a bounding box around the detected plate and displays the recognized text.

Example:

```text
┌─────────────────────────┐
│                         │
│      [ BA12PA3456 ]     │
│                         │
└─────────────────────────┘
```

---

## 6. Result Generation

After processing, the backend generates:

- Processed image or video
- CSV file
- Detection statistics
- Recognized plate information

The React frontend then displays these results.

---

# 📊 CSV Output

The system automatically generates a CSV file containing information such as:

| Column                    | Description                              |
| ------------------------- | ---------------------------------------- |
| `license_plate`           | Recognized license plate text            |
| `first_frame`             | First frame where the plate was detected |
| `first_timestamp_seconds` | Video timestamp of first detection       |
| `yolo_confidence`         | YOLO detection confidence                |
| `ocr_confidence`          | OCR recognition confidence               |

For video processing, duplicate plate numbers are consolidated so that the CSV can provide unique detected plates.

---

# 🛠️ Technologies Used

## Frontend

- React
- Vite
- JavaScript
- CSS
- Lucide React Icons

## Backend

- Python
- FastAPI
- Uvicorn
- OpenCV
- NumPy
- Pandas

## Machine Learning / Computer Vision

- YOLO
- PyTorch
- EasyOCR

## Data Output

- CSV

---

# 📁 Project Structure

![Project Structure](./project_structure.jpg)

> `uploads/`, `results/`, `venv/`, `node_modules/`, and Python cache files are ignored by Git.

---

# 💻 Requirements

Before running the project, install:

- Python 3.10+
- Node.js
- npm
- Git

A CUDA-compatible NVIDIA GPU is recommended for faster processing, but the application can also run on CPU.

---

# 🚀 Installation

## 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Then:

```bash
cd License-Plate-Detection
```

---

# 🐍 Backend Setup

Open a terminal and move into the backend:

```bash
cd backend
```

## Create a Virtual Environment

Windows:

```bash
python -m venv venv
```

Activate it:

```bash
venv\Scripts\activate
```

You should see:

```text
(venv)
```

at the beginning of your terminal.

---

## Install Python Dependencies

```bash
pip install -r requirements.txt
```

The backend uses packages including:

```text
fastapi
uvicorn
opencv-python
numpy
pandas
torch
ultralytics
easyocr
```

---

# ▶️ Start the Backend

From the `backend` directory:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at:

```text
http://127.0.0.1:8000
```

You can also check the API health endpoint:

```text
http://127.0.0.1:8000/api/health
```

---

# ⚛️ Frontend Setup

Open a **new terminal**.

Move to the frontend directory:

```bash
cd frontend
```

Install the Node dependencies:

```bash
npm install
```

---

# ▶️ Start the React Frontend

Run:

```bash
npm run dev
```

Vite will provide a local URL similar to:

```text
http://localhost:5173
```

Open that URL in your browser.

---

# 🔗 Frontend ↔ Backend Connection

The React application communicates with the FastAPI backend through:

```javascript
const API = "http://127.0.0.1:8000";
```

The frontend sends files to FastAPI using REST API requests.

For example:

```text
React
  │
  │ POST /api/detect/image
  ▼
FastAPI
  │
  ▼
YOLO + EasyOCR
  │
  ▼
Result
  │
  ▼
React
```

---

# 🔌 API Endpoints

## Health Check

```http
GET /api/health
```

Returns the backend status and processing device.

---

## Image Detection

```http
POST /api/detect/image
```

Accepts an image file and starts image processing.

Supported formats:

```text
JPG
PNG
WEBP
BMP
```

---

## Video Detection

```http
POST /api/detect/video
```

Accepts a video file and starts video processing.

Supported formats:

```text
MP4
AVI
MOV
MKV
WEBM
```

---

## Job Status

```http
GET /api/jobs/{job_id}
```

Returns the current processing status.

Example:

```json
{
  "job_id": "example-job-id",
  "status": "completed",
  "progress": 100
}
```

---

## Result Files

Processed files are served through:

```http
GET /api/files/{filename}
```

---

# 🧠 Machine Learning Workflow

The system uses a trained YOLO model specifically for license plate detection.

The YOLO model performs:

```text
Input Image
     ↓
License Plate Detection
     ↓
Bounding Box
     ↓
License Plate Crop
     ↓
EasyOCR
     ↓
Text Recognition
```

YOLO is responsible for **finding the license plate**.

EasyOCR is responsible for **reading the characters**.

These two tasks are separated to create the complete license plate recognition pipeline.

---

# ⚡ GPU Support

The backend automatically checks whether CUDA is available.

```python
DEVICE = 0 if torch.cuda.is_available() else "cpu"
```

Therefore:

- NVIDIA CUDA GPU → GPU processing
- No compatible GPU → CPU processing

GPU processing is recommended for larger videos because each frame requires computer-vision processing.

---

# 🖥️ User Interface

The web application provides:

### Navigation

- Home
- How It Works
- Technology

### Detection Workspace

- Video Analysis
- Image Analysis
- Drag-and-drop upload
- File selection
- Processing progress

### Results

- Detection count
- Unique plate count
- Input type
- Processed preview
- Extracted plates
- CSV download

---

# 🧪 Testing

The project should be tested with both image and video inputs.

## Image Test

1. Start FastAPI.
2. Start React.
3. Select **Image Analysis**.
4. Upload a vehicle image.
5. Click **Analyze**.
6. Verify that:
   - Plate is detected.
   - Text is recognized.
   - Processed image appears.
   - Detection statistics are shown.
   - CSV is generated.

## Video Test

1. Select **Video Analysis**.
2. Upload a supported video.
3. Click **Analyze**.
4. Wait for processing to finish.
5. Verify that:
   - Plates are detected.
   - Recognized text appears.
   - Processed video is generated.
   - Detection statistics are shown.
   - CSV is generated.

---

# 🔐 Git & Security

The project ignores generated files and local environments using `.gitignore`.

Example:

```gitignore
backend/data/uploads/
backend/data/results/
backend/__pycache__/
backend/venv/

frontend/node_modules/
frontend/dist/

.env
.env.*

__pycache__/
*.pyc
```

This prevents temporary files, Python cache files, virtual environments, Node dependencies, generated results, and environment files from being committed unnecessarily.

---

# ⚠️ Important Notes

### Model File

The trained YOLO model is required:

```text
backend/models/license_plate_best.pt
```

Make sure the model is available before starting the backend.

### Processing Time

Video processing can take longer than image processing because the system analyzes video frames individually.

Processing speed depends on:

- Video length
- Video resolution
- Number of license plates
- YOLO inference speed
- OCR processing time
- CPU/GPU performance

### Local Application

The current configuration is intended primarily for local use.

The frontend currently connects to:

```text
http://127.0.0.1:8000
```

For production deployment, the frontend API URL and backend hosting configuration would need to be changed.

---

# 🛠️ Troubleshooting

## Backend does not start

Make sure the virtual environment is activated:

```bash
venv\Scripts\activate
```

Then install dependencies:

```bash
pip install -r requirements.txt
```

---

## Frontend cannot connect to backend

Check that FastAPI is running:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Then verify:

```text
http://127.0.0.1:8000/api/health
```

Also make sure the React frontend is running on the expected Vite port.

---

## Model not found

Verify that:

```text
backend/models/license_plate_best.pt
```

exists.

---

## Video processing is slow

Video processing performs detection and OCR across video frames. Using a CUDA-compatible GPU can significantly improve processing speed.

---

# 🎯 Project Goals

The main goals of this project are:

- Automate license plate detection.
- Recognize license plate characters.
- Process both images and videos.
- Provide an easy-to-use web interface.
- Demonstrate integration between a machine-learning backend and modern frontend.
- Export useful detection information for further analysis.

---

# 🔮 Future Improvements

Possible future improvements include:

- Real-time camera/license plate detection
- Improved OCR accuracy
- Automatic vehicle tracking
- Multiple-country plate format support
- Database storage
- User authentication
- Cloud deployment
- Real-time analytics dashboard
- Improved video processing performance
- Search and filtering of detected plates

These features are outside the current core implementation and can be added later if required.

---

# 📚 Key Technologies

| Technology | Purpose                         |
| ---------- | ------------------------------- |
| React      | Frontend user interface         |
| Vite       | Frontend development/build tool |
| FastAPI    | Backend REST API                |
| YOLO       | License plate detection         |
| EasyOCR    | License plate text recognition  |
| OpenCV     | Image and video processing      |
| PyTorch    | Deep learning framework         |
| Pandas     | CSV/data handling               |
| NumPy      | Numerical/image processing      |
| Uvicorn    | FastAPI server                  |

---

# 👨‍💻 Project Summary

This project demonstrates a complete **AI-powered computer vision application** rather than only a machine-learning model.

The architecture separates the application into two major parts:

### Frontend

**React**

Responsible for:

- User interface
- File upload
- Processing status
- Result visualization
- CSV download

### Backend

**FastAPI + Python**

Responsible for:

- API requests
- File processing
- YOLO inference
- OCR
- OpenCV processing
- Result generation
- CSV generation

This separation allows the machine-learning system to be accessed through a modern web application.

---

# 📌 Conclusion

The License Plate Detection & Recognition System provides an end-to-end workflow for detecting and recognizing vehicle license plates from images and videos.

```text
React
  ↓
FastAPI
  ↓
YOLO
  ↓
OpenCV
  ↓
EasyOCR
  ↓
Detected License Plate
  ↓
CSV Export
```

The project demonstrates practical skills in:

- Full-stack development
- REST API development
- Computer vision
- Deep learning
- OCR
- Image/video processing
- Data handling
- React frontend development
- Python backend development

---

## ⭐ If you find this project useful

Feel free to explore the repository, experiment with the system, and improve the detection pipeline.
