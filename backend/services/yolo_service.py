from pathlib import Path

import cv2

from services.deviation_rules import classify_deviations


class YoloService:
    def __init__(self, model_name="yolov8n.pt"):
        self.model_name = model_name
        self._model = None

    @property
    def model(self):
        if self._model is None:
            from ultralytics import YOLO

            self._model = YOLO(self.model_name)
        return self._model

    def analyze(self, image_path, output_path):
        image = cv2.imread(str(image_path))
        if image is None:
            raise ValueError("The uploaded file is not a readable image.")

        height, width = image.shape[:2]
        results = self.model.predict(source=image, conf=0.25, verbose=False)
        detections = []

        for box in results[0].boxes:
            coordinates = [int(value) for value in box.xyxy[0].tolist()]
            class_id = int(box.cls[0].item())
            confidence = round(float(box.conf[0].item()), 3)
            detections.append(
                {
                    "class_name": results[0].names[class_id],
                    "confidence": confidence,
                    "bbox": coordinates,
                }
            )

        deviation_type, forbidden, approved = classify_deviations(
            detections, width, height
        )
        self._annotate(image, detections, forbidden, approved)
        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        if not cv2.imwrite(str(output_path), image):
            raise RuntimeError("Could not save the annotated image.")
        return detections, deviation_type

    @staticmethod
    def _annotate(image, detections, forbidden, approved):
        cv2.rectangle(image, forbidden[:2], forbidden[2:], (40, 40, 230), 3)
        cv2.putText(
            image,
            "Forbidden Walkway",
            (forbidden[0], max(24, forbidden[1] - 10)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (40, 40, 230),
            2,
        )
        cv2.rectangle(image, approved[:2], approved[2:], (35, 190, 95), 3)
        cv2.putText(
            image,
            "Approved Storage Area",
            (approved[0], max(24, approved[1] - 10)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (35, 190, 95),
            2,
        )

        for detection in detections:
            x1, y1, x2, y2 = detection["bbox"]
            label = f'{detection["class_name"]} {detection["confidence"]:.0%}'
            cv2.rectangle(image, (x1, y1), (x2, y2), (245, 175, 55), 2)
            cv2.putText(
                image,
                label,
                (x1, max(20, y1 - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (245, 175, 55),
                2,
            )
