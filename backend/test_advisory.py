import json
import os
import re
import unittest
import urllib.error
from unittest.mock import MagicMock, patch

from advisory import (
    AI_DISCLAIMER,
    DEMO_DISCLAIMER,
    OPENROUTER_TIMEOUT_SECONDS,
    classify_question,
    get_advisory,
    get_deterministic_advisory,
)

DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")


class AdvisoryClassificationTests(unittest.TestCase):
    def test_hindi_devanagari_irrigation_question(self):
        question = "गेहूँ की फसल को अगली बार पानी कब देना चाहिए?"
        result = get_deterministic_advisory(question, language="hi")
        self.assertEqual(result["category"], "irrigation")
        self.assertTrue(result["is_demo_data"])

    def test_hindi_weather_advisory_uses_devanagari(self):
        question = "आज और कल बारिश की संभावना है क्या?"
        result = get_deterministic_advisory(question, language="hi")
        self.assertEqual(result["category"], "weather")
        self.assertRegex(result["title"], DEVANAGARI_RE)
        self.assertRegex(result["summary"], DEVANAGARI_RE)
        self.assertRegex(result["disclaimer"], DEVANAGARI_RE)
        for step in result["steps"]:
            self.assertRegex(step, DEVANAGARI_RE)

    def test_all_hindi_advisories_use_devanagari(self):
        sample_questions = [
            "मेरी फसल के पत्ते पीले पड़ रहे हैं, क्या करूँ?",
            "गेहूँ की फसल को अगली बार पानी कब देना चाहिए?",
            "आज और कल बारिश की संभावना है क्या?",
            "मिट्टी की जाँच और खाद कैसे डालें?",
            "मंडी भाव बताइए",
        ]
        for question in sample_questions:
            result = get_deterministic_advisory(question, language="hi")
            self.assertRegex(result["title"], DEVANAGARI_RE)
            self.assertRegex(result["summary"], DEVANAGARI_RE)
            for step in result["steps"]:
                self.assertRegex(step, DEVANAGARI_RE)

    def test_unrelated_moon_farming_question_returns_unsupported(self):
        question = "मुझे चाँद पर खेती करनी है"
        result = get_deterministic_advisory(question, language="hi")
        self.assertEqual(result["category"], "unsupported")
        self.assertNotEqual(result["category"], "general")
        self.assertIn("फसल स्वास्थ्य", result["summary"])
        self.assertIn("सिंचाई", result["summary"])
        self.assertIn("मौसम", result["summary"])
        self.assertIn("मिट्टी", result["summary"])
        self.assertRegex(result["title"], DEVANAGARI_RE)

    def test_romanized_and_english_preserved(self):
        self.assertEqual(
            classify_question("Meri fasal ke patte peele pad rahe hain"),
            "crop_health",
        )
        self.assertEqual(
            classify_question("When should I irrigate my wheat crop next?"),
            "irrigation",
        )
        self.assertEqual(
            classify_question("Is there a chance of rain today and tomorrow?"),
            "weather",
        )
        self.assertEqual(
            classify_question("How do I improve soil health?"),
            "soil",
        )
        self.assertEqual(
            classify_question("Tell me about mandi prices"),
            "general",
        )


class OpenRouterAdvisoryTests(unittest.TestCase):
    def test_missing_api_key_falls_back_to_demo_advisory(self):
        with patch.dict(os.environ, {}, clear=True):
            result = get_advisory(
                "गेहूँ की फसल को अगली बार पानी कब देना चाहिए?",
                language="hi",
            )
        self.assertEqual(result["category"], "irrigation")
        self.assertTrue(result["is_demo_data"])
        self.assertEqual(result["disclaimer"], DEMO_DISCLAIMER["hi"])

    def test_openrouter_success_returns_ai_advisory(self):
        mock_ai_payload = {
            "category": "irrigation",
            "title": "सिंचाई सलाह",
            "summary": "गेहूँ में पहली सिंचाई बुवाई के 21 दिन बाद करें।",
            "steps": [
                "खेत में मिट्टी की नमी जाँचें।",
                "सुबह या शाम के समय हल्की सिंचाई करें।",
            ],
        }
        mock_response_body = json.dumps(
            {
                "choices": [
                    {
                        "message": {
                            "content": f"```json\n{json.dumps(mock_ai_payload, ensure_ascii=False)}\n```"
                        }
                    }
                ]
            },
            ensure_ascii=False,
        ).encode("utf-8")

        mock_http_response = MagicMock()
        mock_http_response.read.return_value = mock_response_body
        mock_http_response.__enter__.return_value = mock_http_response

        with patch.dict(os.environ, {"OPENROUTER_API_KEY": "test-dummy-key"}):
            with patch(
                "advisory.urllib.request.urlopen",
                return_value=mock_http_response,
            ) as mock_urlopen:
                result = get_advisory(
                    "गेहूँ की फसल को अगली बार पानी कब देना चाहिए?",
                    language="hi",
                )

        self.assertEqual(result["category"], "irrigation")
        self.assertEqual(result["title"], "सिंचाई सलाह")
        self.assertFalse(result["is_demo_data"])
        self.assertEqual(result["disclaimer"], AI_DISCLAIMER["hi"])
        self.assertEqual(len(result["steps"]), 2)
        self.assertNotIn("test-dummy-key", json.dumps(result))
        _, kwargs = mock_urlopen.call_args
        self.assertEqual(kwargs["timeout"], OPENROUTER_TIMEOUT_SECONDS)

    def test_openrouter_timeout_falls_back_to_demo(self):
        with patch.dict(os.environ, {"OPENROUTER_API_KEY": "test-dummy-key"}):
            with patch(
                "advisory.urllib.request.urlopen",
                side_effect=TimeoutError("timed out"),
            ):
                result = get_advisory("When should I irrigate wheat?", language="en")

        self.assertEqual(result["category"], "irrigation")
        self.assertTrue(result["is_demo_data"])
        self.assertEqual(result["disclaimer"], DEMO_DISCLAIMER["en"])

    def test_openrouter_network_error_falls_back_to_demo(self):
        with patch.dict(os.environ, {"OPENROUTER_API_KEY": "test-dummy-key"}):
            with patch(
                "advisory.urllib.request.urlopen",
                side_effect=urllib.error.URLError("network down"),
            ):
                result = get_advisory("Is there a chance of rain?", language="en")

        self.assertEqual(result["category"], "weather")
        self.assertTrue(result["is_demo_data"])
        self.assertEqual(result["disclaimer"], DEMO_DISCLAIMER["en"])

    def test_openrouter_invalid_json_falls_back_to_demo(self):
        mock_http_response = MagicMock()
        mock_http_response.read.return_value = json.dumps(
            {"choices": [{"message": {"content": "not valid json"}}]}
        ).encode("utf-8")
        mock_http_response.__enter__.return_value = mock_http_response

        with patch.dict(os.environ, {"OPENROUTER_API_KEY": "test-dummy-key"}):
            with patch(
                "advisory.urllib.request.urlopen",
                return_value=mock_http_response,
            ):
                result = get_advisory("My crop leaves are turning yellow", language="en")

        self.assertEqual(result["category"], "crop_health")
        self.assertTrue(result["is_demo_data"])
        self.assertEqual(result["disclaimer"], DEMO_DISCLAIMER["en"])


if __name__ == "__main__":
    unittest.main()
