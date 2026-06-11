# Visual Operational Excellence System - YOLO Demo

A one-zone proof-of-concept for AI-assisted operational compliance in **Zone 102 - Storage**. Save an approved baseline image, upload a current image, and the demo uses OpenCV image comparison to identify visual changes, apply relative-area deviation rules, draw an annotated image, and update the operational dashboard.

## What the demo detects

- **No Deviation:** significant changed area is below 3% and the current image matches the approved baseline.
- **Blocked Walkway:** significant visual change occurs inside the forbidden walkway.
- **Object Out of Position:** significant visual change occurs outside the approved storage area.
- **Multiple Deviations:** both rules are triggered.
- **Visual Change Detected:** significant visual change occurs without triggering either programmed zone rule.

The forbidden walkway is the bottom-middle area of the image. The approved storage area is the upper-left area. Both regions scale with the saved baseline dimensions. The existing YOLO service remains available as optional project code, but the main analysis flow does not require YOLO inference.

## Local run

Open a terminal in the project root, then start the backend:

Requires Python 3.10+.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API is available at `http://localhost:8000`.

YOLO is not required for baseline comparison. To install the optional retained YOLO service as well, use `pip install -r requirements-yolo.txt`.

Open a second terminal in the project root, then start the frontend:

Requires Node.js 18+.

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

The frontend defaults to `http://localhost:8000`. To use another API URL, create `frontend/.env`:

```text
VITE_API_URL=https://your-backend.example.com
```

## Optional sample images

Place demo images at:

```text
frontend/public/sample-images/normal_zone_102.jpg
frontend/public/sample-images/object_out_of_position.jpg
frontend/public/sample-images/blocked_walkway.jpg
frontend/public/sample-images/multiple_deviation.jpg
```

The sample buttons show a friendly message when a corresponding image is absent.

## API

- `GET /` returns the API health message.
- `POST /baseline` saves or replaces the Zone 102 baseline image.
- `GET /baseline` returns baseline availability and its static URL.
- `DELETE /baseline` deletes the active baseline.
- `POST /analyze` accepts an image in the multipart form field named `image`.
- `/baselines/<filename>` serves the saved baseline preview.
- `/outputs/<filename>` serves generated annotated images.
- Interactive API documentation is available at `/docs`.

## Deployment

### Production build

Build the frontend locally with:

```powershell
cd frontend
npm install
npm run build
```

The production files are generated in `frontend/dist/`. `VITE_API_URL` is read at build time and must contain the public backend URL without a trailing slash.

### Deploy backend on Railway

1. Push the project to a Git repository and create a new Railway project from that repository.
2. Set the Railway service **Root Directory** to `backend`.
3. Set the Railway service **Config File Path** to `/backend/railway.json`. Railway config paths do not automatically follow the service Root Directory.
4. Railway uses Python 3.11 from `backend/.python-version` and starts the API with `python start.py`.
5. `backend/start.py` binds to `0.0.0.0` and reads Railway's `PORT` environment variable.
6. Generate a public Railway domain and confirm that opening it returns:

```json
{"message":"Visual Operational Excellence YOLO Demo API is running"}
```

Baselines, uploads, and annotated outputs use Railway's temporary local filesystem unless a Railway Volume is attached. The application creates `backend/baselines/`, `backend/uploads/`, and `backend/outputs/` automatically when they are missing.

### Deploy frontend on Vercel

1. Copy the public Railway backend URL, for example `https://your-api.up.railway.app`.
2. Import the same Git repository into Vercel.
3. Set the Vercel project **Root Directory** to `frontend`.
4. Add the environment variable `VITE_API_URL` with the copied Railway backend URL. Add it for Production and Preview environments as needed.
5. Deploy. Vercel runs `npm run build` and publishes `frontend/dist/`.

The included `frontend/vercel.json` configures the Vite production build and SPA fallback. CORS is intentionally open on the backend for this proof-of-concept.

## Notes

This demo uses a general pretrained model and rule-based regions. It is designed for a small set of demonstration images, not production safety monitoring or custom pallet recognition.
