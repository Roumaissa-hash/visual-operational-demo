SCORES = {
    "No Deviation": 95,
    "Stable": 95,
    "Object Out of Position": 75,
    "Blocked Walkway": 62,
    "Multiple Deviations": 45,
    "Visual Change Detected": 82,
}

SEVERITIES = {
    "No Deviation": "Low",
    "Stable": "Low",
    "Object Out of Position": "High",
    "Blocked Walkway": "Critical",
    "Multiple Deviations": "Critical",
    "Visual Change Detected": "Medium",
}


def score_deviation(deviation_type):
    return {
        "status": (
            "Stable"
            if deviation_type in {"Stable", "No Deviation"}
            else "Deviation Detected"
        ),
        "severity": SEVERITIES[deviation_type],
        "compliance_score": SCORES[deviation_type],
        "alert_generated": deviation_type not in {"Stable", "No Deviation"},
    }
