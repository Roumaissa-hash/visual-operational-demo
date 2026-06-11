FORBIDDEN_REGION = (0.25, 0.65, 0.75, 0.95)
APPROVED_REGION = (0.05, 0.15, 0.55, 0.65)


def scale_region(region, width, height):
    x1, y1, x2, y2 = region
    return (
        int(x1 * width),
        int(y1 * height),
        int(x2 * width),
        int(y2 * height),
    )


def intersection_over_object(box, region):
    x1, y1, x2, y2 = box
    rx1, ry1, rx2, ry2 = region
    intersection_width = max(0, min(x2, rx2) - max(x1, rx1))
    intersection_height = max(0, min(y2, ry2) - max(y1, ry1))
    intersection_area = intersection_width * intersection_height
    object_area = max(1, (x2 - x1) * (y2 - y1))
    return intersection_area / object_area


def classify_deviations(detections, image_width, image_height):
    forbidden = scale_region(FORBIDDEN_REGION, image_width, image_height)
    approved = scale_region(APPROVED_REGION, image_width, image_height)
    blocked_walkway = False
    out_of_position = False

    for detection in detections:
        box = detection["bbox"]
        center_x = (box[0] + box[2]) / 2
        center_y = (box[1] + box[3]) / 2

        if intersection_over_object(box, forbidden) > 0.15:
            blocked_walkway = True

        if not (
            approved[0] <= center_x <= approved[2]
            and approved[1] <= center_y <= approved[3]
        ):
            out_of_position = True

    if blocked_walkway and out_of_position:
        deviation_type = "Multiple Deviations"
    elif blocked_walkway:
        deviation_type = "Blocked Walkway"
    elif out_of_position:
        deviation_type = "Object Out of Position"
    else:
        deviation_type = "Stable"

    return deviation_type, forbidden, approved
