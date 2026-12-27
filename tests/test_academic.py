"""Check the published curriculum, references and independent quiz calculations."""
import json
from math import exp, hypot, log2, sqrt
from pathlib import Path
import re
import sys
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from academic import BOOKS, PLAN, objectives, reading_list, references, validate

CATALOG = json.loads((ROOT / 'assets/lessons.json').read_text())
TITLES = {t['slug']: t['title'] for t in CATALOG}


class AcademicTests(TestCase):
    def test_curriculum_and_citations(self):
        validate(list(TITLES))
        self.assertEqual(set(BOOKS), {u for slug in TITLES for u in references(slug)})
        for item in CATALOG:
            slug = item['slug']
            with self.subTest(slug=slug):
                self.assertEqual(item['requires'], PLAN[slug]['requires'])
                self.assertEqual(item['outcome'], PLAN[slug]['outcome'])
                self.assertEqual(item['references'], list(references(slug)))
                page = (ROOT / slug / 'index.html').read_text()
                self.assertIn(objectives(slug, TITLES), page)
                data = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', page)[1])
                self.assertEqual(data['citation'], item['references'])
                self.assertEqual(data['teaches'], item['outcome'])
                for html in [page, (ROOT / slug / 'laboratorium/index.html').read_text()]:
                    self.assertEqual(html.count('id="referensi"'), 1)
                    self.assertIn(reading_list(slug), html)

    def test_calculation_keys(self):
        # Separate derivations from the numbers in the exercise prompts.
        expected = {
            'pandas': ((4+8)/2, (4+8)/3),
            'statistika': ((2+4+9)/3, sorted([2,4,9])[1]),
            'peluang': (10/40, 6/10),
            'vektor-matriks': (1*2+4*3, 3*4),
            'pembagian-data': (.15*200, 150-20-30),
            'imputasi': ((2+8)/2, sorted([1,4,13])[1]),
            'standardisasi': ((18-12)/3, (8-4)/(12-4)),
            'encoding': (len(set('ABCDE')), sum([0,1,0])),
            'jarak': (hypot(6,8), abs(-6)+8),
            'linear-regression': (3*4+2, 11-14),
            'galat-regresi': ((abs(-3)+5)/2, sqrt(16)),
            'logistic-regression': (1/(1+exp(0)), sum(p>=.6 for p in [.2,.6,.9])),
            'evaluasi-model': (6/(6+2), 6/(6+4)),
            'precision-recall': (9/(9+3), 9/(9+1)),
            'validasi-silang': (120/6, 120*5/6),
            'bias-varians': ((8-5)**2, sum((p-4)**2 for p in [2,6])/2),
            'knn': ('ABAAB'.count('A'), 'BBAB'.count('B')/4),
            'decision-tree': (-2*.5*log2(.5), 1-.25),
            'naive-bayes': (.4*.5, .2/(.2+.3)),
            'clustering': ((2+4+9)/3, (2-4)**2+(6-4)**2),
            'polinomial': ((-4)**2, 2+3+3**2),
            'ridge': (12/(4+2), 3*(-2)**2),
            'lasso': (abs(-3)+2, max(7-2,0)),
            'seleksi-fitur': (sum(v>1 for v in [1,2,3]), (7-7)**2),
            'svm': (max(0,1-(-2)), max(0,1-3)),
            'kernel-rbf': (3**2, exp(-1*0**2)),
            'bagging': ((3+4+8)/3, 4*20),
            'random-forest': ((.1+.6+.5)/3, sum(p>=.5 for p in [.51,.51,0])),
            'adaboost': ((1-.25)/.25, .1+.2),
            'gradient-boosting': (7-10, 10+.25*(-4)),
            'pencarian-parameter': (4*5, 6*4),
            'kurva-belajar': (92-75, 450-200),
            'pca': (6/(6+3+1), 100*(6+3)/(6+3+1)),
            'hierarkis': (min(3,5,7), (3+5+7)/3),
            'dbscan': (sum(abs(x-2)<=1 for x in [1,2,3,8]), 3*int(3>=4)),
            'gmm': (3/(3+1), 1-.8),
            'anomali': ((2+4)/2, sum(x>3 for x in [1,3,4,6])),
            'market-basket': (12/60, 12/20),
            'biaya-kelas': (3*7, 2+4*3),
            'kalibrasi': (18/30, abs(70-50)),
            'permutasi': (90-83, 75-78),
            'pdp': ((6+14)/2, 2*3),
            'validasi-waktu': (12+1, 8+4-1),
            'churn-prediction': (5/20, 8*3),
            'pemodelan-pencarian': (2+5+1, 7+3),
            'teknik-pemecahan': (2**3, 3),
            'penalaran-ketidakpastian': (.3*.8, 1/(1-.75)),
            'algoritma-genetika': (3/12, 100//20-1),
            'kecerdasan-kawanan-fuzzy': (10*(1-.2), min(.4,.7)),
            'jaringan-syaraf-tiruan': (2*4-3, 3/2),
            'forward-propagation': (2*4+3, 11-2),
            'nonlinearity-activation': (max(0,-4), .5*(1-.5)),
            'gradient-descent': (5-.25*4, 2-.5*(-6)),
            'generalizing-gd': (3*4, 3*(-2)),
            'streetlight-backprop': (2+0*4+3, (5-2)**2),
            'backprop-visualizer': (3*(-2), 4-1),
            'autograd': (2*3, 6+6),
            'optimizer': (.1*5, .9*2+.1*4),
            'regularization': ((1-.2)*100, 1/.5),
            'cnn-basics': ((7-3)//1+1, max(1,3,2,5)),
            'object-detection': (8+7-5, 5/(8+7-5)),
            'rnn': (2*3+.5*2, .5**3),
            'lstm-attention': (8*.25, 2*.25+6*.75),
            'self-attention': (6/sqrt(4), exp(1)/(2*exp(1))),
            'transformer': (len(range(1,4)), 4*8),
            'tokenisasi-indonesia': (2+1+3, 10/4),
            'word-embeddings': (hypot(3,4), 1*0+0*1),
            'text-classification': (2-3, 16/20),
            'ner': (3/4, 2*3/(4+6)),
            'summarization': (len('ACD'), 2*3/(4+4)),
            'question-answering': (6-3+1, 2*2/(3+5)),
            'rag-berbukti': (2/4, 3/4),
            'evaluasi-generatif': (4/5, 2*3/(6+4)),
        }
        for item in CATALOG:
            key = item['slug'].split('/')[-1]
            with self.subTest(topic=key):
                for (_, answer, _), value in zip(item['calculations'], expected.pop(key), strict=True):
                    self.assertAlmostEqual(answer, value)
        self.assertFalse(expected)
