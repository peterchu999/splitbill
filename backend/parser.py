import json
import os
import re
import requests

OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")
MODEL = "llama3.2:3b"

_PROMPT = """\
Parse this restaurant receipt OCR text into structured data.

Return a JSON object with a single key "items" containing an array. Each element must have:
- "name": item description (string)
- "qty": quantity (number, default 1)
- "unit_price": price per unit (number, no currency symbols)
- "total": line total (number, negative for discounts)
- "type": exactly one of: "item", "tax", "service_charge", "discount", "total"

Classification rules:
- Regular menu/food lines: "item"
- Tax / VAT / GST lines: "tax"
- Service charge / gratuity / tip lines: "service_charge"
- Discounts / promo codes: "discount"
- The final grand total line: "total"
- Skip restaurant name, address, date, table number, and blank separator lines
- If unit_price is unknown, set it equal to total

OCR text:
{text}

Return only the JSON object, no explanation."""


def parse_bill(raw_text: str) -> list:
    response = requests.post(
        f"{OLLAMA_HOST}/api/generate",
        json={
            "model": MODEL,
            "prompt": _PROMPT.format(text=raw_text),
            "stream": False,
            "format": "json",
        },
        timeout=120,
    )
    response.raise_for_status()

    raw = response.json().get("response", "{}")

    try:
        parsed = json.loads(raw)

        if isinstance(parsed, list):
            return parsed

        if isinstance(parsed, dict):
            for key in ("items", "data", "results", "bill_items", "line_items"):
                if key in parsed and isinstance(parsed[key], list):
                    return parsed[key]
            # Model returned a dict but not with a known key — try first list value
            for v in parsed.values():
                if isinstance(v, list):
                    return v

    except json.JSONDecodeError:
        match = re.search(r"\[.*\]", raw, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except json.JSONDecodeError:
                pass

    return []
