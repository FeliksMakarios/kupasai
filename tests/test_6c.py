"""Check that shuffling the options preserves each authored answer and rationale."""
from collections import Counter
from decimal import Decimal
import json
from pathlib import Path
import re
import sys
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from foundations import PRACTICE
from quizzes import CHECKS, CHOICES


def normalized_option(value):
    """Treat 0,50, 0.5 and 50% as equivalent scalar options."""
    text = ' '.join(value.casefold().split()).replace('−', '-')
    if re.fullmatch(r'[+-]?\d+(?:[.,]\d+)?\s*%?', text):
        number = Decimal(text.rstrip('%').replace(',', '.'))
        return number / 100 if text.endswith('%') else number
    return text


class QuizPublicationTests(TestCase):
    @classmethod
    def setUpClass(cls):
        catalog = json.loads((ROOT / 'assets/lessons.json').read_text())
        cls.items = {item['slug'].split('/')[-1]: item for item in catalog}

    def test_authoring_keys(self):
        self.assertEqual(set(self.items), set(CHECKS))
        self.assertEqual(set(self.items), set(CHOICES))
        self.assertEqual(set(self.items), set(PRACTICE))
        for key, item in self.items.items():
            with self.subTest(key=key):
                for group, source in [('questions', CHECKS[key]),
                                      ('calculations', PRACTICE[key]['calculations'])]:
                    self.assertEqual(item[group], [list(q) for q in source])
                for _, answer, _ in item['questions']:
                    self.assertIs(type(answer), bool)
                for group, source in [('choices', CHOICES[key]),
                                      ('cases', PRACTICE[key]['cases'])]:
                    for raw, published in zip(source, item[group], strict=True):
                        question, options, rationale = raw
                        prompt, rotated, index, explanation = published
                        self.assertEqual(prompt, question)
                        self.assertEqual(rationale, explanation)
                        self.assertEqual(Counter(options), Counter(rotated))
                        self.assertEqual(options[0], rotated[index])

    def test_distinct_distractors(self):
        self.assertEqual(normalized_option('50 %'), normalized_option('0,50'))
        self.assertEqual(normalized_option('−0.5'), normalized_option('-0,50'))
        for key, item in self.items.items():
            for prompt, options, _, _ in item['cases'] + item['choices']:
                with self.subTest(key=key, prompt=prompt):
                    self.assertEqual(len(set(map(normalized_option, options))), len(options))
