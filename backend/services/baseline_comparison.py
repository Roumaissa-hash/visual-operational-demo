from pathlib import Path

import cv2
import numpy as np


CONTROLLED_WALKWAY_REGION = (0.32, 0.45, 0.68, 0.95)
YOLO_CONFIDENCE = 0.25
MINIMUM_GENERIC_OBJECT_RATIO = 0.02
FALLBACK_HEIGHT_RATIO = 0.70
FALLBACK_MINIMUM_AREA_RATIO = 0.12
BARRIER_MINIMUM_WIDTH_RATIO = 0.45
BARRIER_MAXIMUM_HEIGHT_RATIO = 0.35
BARRIER_MINIMUM_AREA = 2500
BARRIER_MINIMUM_ASPECT_RATIO = 3.0
BARRIER_MINIMUM_Y_RATIO = 0.05
BARRIER_MAXIMUM_Y_RATIO = 0.65
HOUGH_MINIMUM_WIDTH_RATIO = 0.35
HOUGH_CROSSING_WIDTH_RATIO = 0.90
ACCEPTED_BLOCKING_CLASSES = {
    "backpack",
    "bottle",
    "box",
    "chair",
    "dining table",
    "pallet",
    "person",
    "suitcase",
    "truck",
}


class BaselineComparisonService:
    def __init__(self, model_path=None):
        self.model_path = Path(
            model_path or Path(__file__).resolve().parents[1] / "yolov8n.pt"
        )
        self._model = None

    @property
    def model(self):
        if self._model is None:
            from ultralytics import YOLO

            self._model = YOLO(str(self.model_path))
        return self._model

    def analyze(self, current_path, output_path):
        current = cv2.imread(str(current_path))
        if current is None:
            raise ValueError("The uploaded file is not a readable image.")

        height, width = current.shape[:2]
        walkway = self._scale_region(CONTROLLED_WALKWAY_REGION, width, height)
        selected_object = None
        object_detection_source = "none"
        ignored_floor_marking_count = 0

        try:
            selected_object, ignored_count = self._find_yolo_object(current, walkway)
            ignored_floor_marking_count += ignored_count
        except Exception:
            selected_object = None

        if selected_object is not None:
            object_detection_source = "yolo"
        else:
            selected_object, ignored_count = self._find_barrier(current, walkway)
            ignored_floor_marking_count += ignored_count
            if selected_object is not None:
                object_detection_source = "barrier_detection"
            else:
                selected_object, ignored_count = self._find_fallback_object(
                    current,
                    walkway,
                )
                ignored_floor_marking_count += ignored_count
                if selected_object is not None:
                    object_detection_source = "opencv_fallback"

        blocked = selected_object is not None
        deviation_type = "Blocked Walkway" if blocked else "Clear Walkway"
        assessment = {
            "status": "Deviation Detected" if blocked else "Stable",
            "severity": "Critical" if blocked else "Low",
            "compliance_score": 62 if blocked else 95,
            "alert_generated": blocked,
        }
        changed_regions = self._annotate(
            current,
            selected_object,
            walkway,
            deviation_type,
        )
        walkway_area = max(1, (walkway[2] - walkway[0]) * (walkway[3] - walkway[1]))
        changed_area_percentage = round(
            selected_object["area"] / walkway_area * 100, 2
        ) if selected_object is not None else 0.0

        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        if not cv2.imwrite(str(output_path), current):
            raise RuntimeError("Could not save the annotated image.")

        return {
            **assessment,
            "deviation_type": deviation_type,
            "changed_area_percentage": changed_area_percentage,
            "changed_regions": changed_regions,
            "walkway_detection_source": "approved_rule_roi",
            "object_detection_source": object_detection_source,
            "ignored_floor_marking_count": ignored_floor_marking_count,
            "selected_object_class": (
                selected_object["class_name"] if selected_object is not None else None
            ),
            "selected_object_confidence": (
                selected_object["confidence"] if selected_object is not None else None
            ),
            "deviation_area_percentage": changed_area_percentage,
            "detected_objects": changed_regions,
        }

    @staticmethod
    def _scale_region(region, width, height):
        x1, y1, x2, y2 = region
        return (
            int(x1 * width),
            int(y1 * height),
            int(x2 * width),
            int(y2 * height),
        )

    def _find_yolo_object(self, current, walkway):
        image_height, image_width = current.shape[:2]
        image_area = image_width * image_height
        x1, y1, x2, y2 = walkway
        results = self.model.predict(source=current, conf=YOLO_CONFIDENCE, verbose=False)
        candidates = []
        ignored_floor_marking_count = 0
        walkway_height = y2 - y1
        walkway_width = x2 - x1

        for box in results[0].boxes:
            coordinates = [int(value) for value in box.xyxy[0].tolist()]
            bx1, by1, bx2, by2 = coordinates
            center_x = (bx1 + bx2) / 2
            center_y = (by1 + by2) / 2
            if not (x1 <= center_x <= x2 and y1 <= center_y <= y2):
                continue

            class_id = int(box.cls[0].item())
            class_name = results[0].names[class_id]
            confidence = round(float(box.conf[0].item()), 3)
            box_area = max(0, bx2 - bx1) * max(0, by2 - by1)
            local_box = [bx1 - x1, by1 - y1, bx2 - x1, by2 - y1]
            if self._is_floor_marking(local_box, walkway_width, walkway_height):
                box_height = max(0, by2 - by1)
                if (
                    box_area < image_area * 0.04
                    and box_height < walkway_height * 0.25
                ):
                    ignored_floor_marking_count += 1
                    continue
            if (
                class_name.lower() not in ACCEPTED_BLOCKING_CLASSES
                and box_area < image_area * MINIMUM_GENERIC_OBJECT_RATIO
            ):
                continue
            candidates.append(
                {
                    "class_name": class_name,
                    "confidence": confidence,
                    "bbox": coordinates,
                    "area": box_area,
                }
            )

        return (
            max(candidates, key=lambda detection: detection["area"], default=None),
            ignored_floor_marking_count,
        )

    @staticmethod
    def _find_barrier(current, walkway):
        x1, y1, x2, y2 = walkway
        walkway_roi = current[y1:y2, x1:x2]
        roi_height, roi_width = walkway_roi.shape[:2]
        hsv = cv2.cvtColor(walkway_roi, cv2.COLOR_BGR2HSV)
        yellow_mask = cv2.inRange(
            hsv,
            np.array([15, 70, 70], dtype=np.uint8),
            np.array([40, 255, 255], dtype=np.uint8),
        )
        black_mask = cv2.inRange(
            hsv,
            np.array([0, 0, 0], dtype=np.uint8),
            np.array([180, 255, 80], dtype=np.uint8),
        )
        combined = cv2.bitwise_or(yellow_mask, black_mask)
        combined = cv2.morphologyEx(
            combined,
            cv2.MORPH_CLOSE,
            cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7)),
        )
        combined = cv2.dilate(
            combined,
            cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5)),
        )

        contours, _ = cv2.findContours(
            combined,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE,
        )
        candidates = []
        ignored_floor_marking_count = 0
        for contour in contours:
            area = cv2.contourArea(contour)
            x, y, width, height = cv2.boundingRect(contour)
            if BaselineComparisonService._is_floor_marking(
                [x, y, x + width, y + height],
                roi_width,
                roi_height,
            ):
                ignored_floor_marking_count += 1
                continue
            if width < roi_width * BARRIER_MINIMUM_WIDTH_RATIO:
                continue
            if height < 15 or height > roi_height * BARRIER_MAXIMUM_HEIGHT_RATIO:
                continue
            if area < BARRIER_MINIMUM_AREA or width / max(1, height) < BARRIER_MINIMUM_ASPECT_RATIO:
                continue
            if not (
                roi_height * BARRIER_MINIMUM_Y_RATIO
                <= y
                <= roi_height * BARRIER_MAXIMUM_Y_RATIO
            ):
                continue
            yellow_ratio = cv2.countNonZero(yellow_mask[y : y + height, x : x + width]) / max(
                1, width * height
            )
            if yellow_ratio < 0.03:
                continue
            candidates.append(
                BaselineComparisonService._barrier_detection(
                    x1 + x,
                    y1 + y,
                    x1 + x + width,
                    y1 + y + height,
                    area,
                )
            )

        if candidates:
            return (
                max(candidates, key=lambda detection: detection["area"]),
                ignored_floor_marking_count,
            )
        line_detection, line_ignored_count = BaselineComparisonService._find_barrier_line(
            walkway_roi,
            walkway,
            yellow_mask,
        )
        return line_detection, ignored_floor_marking_count + line_ignored_count

    @staticmethod
    def _find_barrier_line(walkway_roi, walkway, yellow_mask):
        x1, y1, _, _ = walkway
        roi_height, roi_width = walkway_roi.shape[:2]
        gray = cv2.cvtColor(walkway_roi, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 60, 150)
        lines = cv2.HoughLinesP(
            edges,
            1,
            np.pi / 180,
            threshold=50,
            minLineLength=int(roi_width * HOUGH_MINIMUM_WIDTH_RATIO),
            maxLineGap=30,
        )
        if lines is None:
            return None, 0

        candidates = []
        ignored_floor_marking_count = 0
        for line in lines[:, 0]:
            lx1, ly1, lx2, ly2 = [int(value) for value in line]
            width = abs(lx2 - lx1)
            vertical_change = abs(ly2 - ly1)
            center_y = (ly1 + ly2) / 2
            if width < roi_width * HOUGH_CROSSING_WIDTH_RATIO:
                continue
            if vertical_change > max(8, width * 0.12):
                continue
            if not (
                roi_height * BARRIER_MINIMUM_Y_RATIO
                <= center_y
                <= roi_height * BARRIER_MAXIMUM_Y_RATIO
            ):
                continue
            line_y1 = max(0, min(ly1, ly2) - 12)
            line_y2 = min(roi_height, max(ly1, ly2) + 13)
            line_x1 = max(0, min(lx1, lx2) - 8)
            line_x2 = min(roi_width, max(lx1, lx2) + 9)
            if BaselineComparisonService._is_floor_marking(
                [line_x1, line_y1, line_x2, line_y2],
                roi_width,
                roi_height,
            ):
                ignored_floor_marking_count += 1
                continue
            yellow_ratio = cv2.countNonZero(
                yellow_mask[line_y1:line_y2, line_x1:line_x2]
            ) / max(1, (line_y2 - line_y1) * (line_x2 - line_x1))
            if yellow_ratio < 0.02:
                continue
            candidates.append(
                BaselineComparisonService._barrier_detection(
                    x1 + line_x1,
                    y1 + line_y1,
                    x1 + line_x2,
                    y1 + line_y2,
                    (line_x2 - line_x1) * (line_y2 - line_y1),
                )
            )

        return (
            max(candidates, key=lambda detection: detection["area"], default=None),
            ignored_floor_marking_count,
        )

    @staticmethod
    def _barrier_detection(x1, y1, x2, y2, area):
        return {
            "class_name": "safety_barrier",
            "confidence": None,
            "bbox": [x1, y1, x2, y2],
            "area": area,
            "annotation_label": "Barrier Obstruction",
        }

    @staticmethod
    def _find_fallback_object(current, walkway):
        x1, y1, x2, y2 = walkway
        walkway_roi = current[y1:y2, x1:x2]
        object_height = int(walkway_roi.shape[0] * FALLBACK_HEIGHT_RATIO)
        object_roi = walkway_roi[:object_height]

        gray = cv2.cvtColor(object_roi, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, 60, 150)
        margin = int(edges.shape[1] * 0.06)
        edges[: int(edges.shape[0] * 0.08), :] = 0
        edges[:, :margin] = 0
        edges[:, -margin:] = 0

        merged = cv2.morphologyEx(
            edges,
            cv2.MORPH_CLOSE,
            cv2.getStructuringElement(cv2.MORPH_RECT, (21, 15)),
            iterations=2,
        )
        merged = cv2.dilate(
            merged,
            cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7)),
            iterations=2,
        )
        contours, _ = cv2.findContours(
            merged,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE,
        )
        walkway_area = max(1, walkway_roi.shape[0] * walkway_roi.shape[1])
        valid_contours = [
            contour for contour in contours
            if cv2.contourArea(contour) >= walkway_area * FALLBACK_MINIMUM_AREA_RATIO
        ]
        filtered_contours = []
        ignored_floor_marking_count = 0
        for contour in valid_contours:
            x, y, width, height = cv2.boundingRect(contour)
            spans_scene_boundaries = (
                x <= walkway_roi.shape[1] * 0.03
                and y <= walkway_roi.shape[0] * 0.03
                and x + width >= walkway_roi.shape[1] * 0.97
            )
            if (
                y > walkway_roi.shape[0] * 0.55
                and height < walkway_roi.shape[0] * 0.30
                and width < walkway_roi.shape[1] * 0.40
            ) or spans_scene_boundaries or BaselineComparisonService._is_floor_marking(
                [x, y, x + width, y + height],
                walkway_roi.shape[1],
                walkway_roi.shape[0],
            ):
                ignored_floor_marking_count += 1
                continue
            filtered_contours.append(contour)

        main_contour = max(filtered_contours, key=cv2.contourArea, default=None)
        if main_contour is None:
            return None, ignored_floor_marking_count

        x, y, width, height = cv2.boundingRect(main_contour)
        return (
            {
                "class_name": "blocking_object",
                "confidence": None,
                "bbox": [x1 + x, y1 + y, x1 + x + width, y1 + y + height],
                "area": cv2.contourArea(main_contour),
            },
            ignored_floor_marking_count,
        )

    @staticmethod
    def _is_floor_marking(box, roi_width, roi_height):
        x1, y1, x2, y2 = box
        width = max(0, x2 - x1)
        height = max(0, y2 - y1)
        center_x = (x1 + x2) / 2
        aspect_ratio = width / max(1, height)
        return (
            y1 >= roi_height * 0.55
            and roi_width * 0.25 <= center_x <= roi_width * 0.75
            and width < roi_width * 0.35
            and height < roi_height * 0.25
            and aspect_ratio < BARRIER_MINIMUM_ASPECT_RATIO
        )

    @staticmethod
    def _annotate(image, selected_object, walkway, deviation_type):
        red = (40, 40, 230)
        orange = (0, 140, 255)
        cv2.rectangle(image, walkway[:2], walkway[2:], red, 3)
        cv2.putText(
            image,
            "Approved Controlled Walkway",
            (walkway[0], max(24, walkway[1] - 10)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            red,
            2,
        )

        changed_regions = []
        if selected_object is not None:
            box = selected_object["bbox"]
            cv2.rectangle(image, tuple(box[:2]), tuple(box[2:]), orange, 3)
            cv2.putText(
                image,
                selected_object.get("annotation_label", "Deviation Object"),
                (box[0], max(24, box[1] - 10)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                orange,
                2,
            )
            changed_regions.append(
                {
                    "class_name": selected_object["class_name"],
                    "confidence": selected_object["confidence"],
                    "bbox": box,
                }
            )

        cv2.putText(
            image,
            deviation_type,
            (20, 38),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            red if deviation_type == "Blocked Walkway" else (35, 190, 95),
            2,
        )
        return changed_regions
