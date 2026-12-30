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
            'normalisasi': (6, 6-2),
            'jarak-edit': (len("buku"), int("a"!="u")),
            'bpe': (len("membaca"), 7-4),
            'bag-of-words': (len(set("saya suka buku saya suka puisi".split())), 2+2),
            'tf-idf': (log2(8/2), 3*log2(8/4)),
            'bigram': (6/10, 10-7),
            'laplace': (1/(6+4), 7/10),
            'perpleksitas': (2**2, -log2(.25)),
            'kosinus-teks': (2+3, 4/(2*2)),
            'sentimen-indonesia': (1+1, -1-1),
            'kelas-kata': (10-3, 5*100/10),
            'dependensi': (1+1, 2),
            'masking': (-log2(.5), 100-70),
            'masker-kausal': (6-2, sum(range(1,4))),
            'temperatur': (4+2+1, 4/2),
            'top-k': (40+30+15, 100*40/40),
            'top-p': (3+1, 40+30),
            'beam-search': (.8*.5, .2*.9),
            'bleu-unigram': (2+min(1,5), 300/(2+4)),
            'potongan-rag': ((12+4)//5, 5-4),
            'mrr': (1/4, (1+.5+0)/3),
            'evaluasi-indonlu': (81+6, (90+50)/2),
            'korelasi': ((1+2+3)/3, 0/2),
            'minmax': ((16-10)/30, min(1,39/30)),
            'skala-robust': ((12-20)/16, 20+1.5*16),
            'baseline-mayoritas': (100*15/20, 20-11),
            'spesifisitas': (100*18/20, 100*(20-14)/20),
            'f-beta': (2*.6*.6/(.6+.6), 1.25/2),
            'r-kuadrat': (1-4/8, (6-3)**2),
            'log-loss': (1-.3, log2(1)),
            'knn-berbobot': (1/5, 3/(3+2)),
            'silhouette': ((1-4)/4, (8-2)/8),
            'elastic-net': (abs(3)+abs(-1), .5*(9+1)),
            'huber': (2*(4-1), .5*2**2),
            'kuantil': (3/10, .5*(6-2)),
            'brier': (3/4, .5**2),
            'voting': (21/30, 1+1+0),
            'stacking': (1+.75*4, .25*4),
            'validasi-kelompok': (4+6, 100*7/14),
            'batch-normalization': ((2+4+6)/3, 1.5*2+1),
            'pooling': (max(2,6,0,9), (2+6+8)/4),
            'residual-network': (6+2-.5*6, 1-.5),
            'gradient-clipping': (3*2/5, min(5,8)),
            'embedding-lookup': (100*6, 800*4),
            'keragaman-leksikal': (len(set('ibu beli nasi ibu beli'.split())), 5*100/8),
            'jendela-ngram': (6-2+1, 6-1),
            'wordpiece': (len(['ber','ma','in']), len('bermain')-len('berma')),
            'interpolasi-ngram': ((.6+.1)/2, .8*.6+.2*.1),
            'emisi-hmm': (.2*.3, .15/(.15+.05)),
            'viterbi': (.1*.2*.6, 1-.7),
            'penalti-bleu': (exp(0), .75*1),
            'rouge-l': (len('banjir menutup jalan utama'.split()), 2*4/(4+6)),
            'wer': (100*6/5, 5-1+3),
            'recall-k': (int(1<=6)+int(3<=6), 3/8),
            'average-precision': ((.5+2/8)/2, (.4+.8)/2),
            'expectimax': ((.5*10-.5*2), 10-4),
            'faktorisasi-bayes': (.5*.9*.6, .2*.9),
            'marginalisasi': (.9*.4+.2*.6, .2*(1-.7)),
            'rantai-markov': (.7*.7+.3*.2, 1-.7),
            'filter-hmm': (.7*.6+.2*.4, .4/(.4+.1)),
            'diskonto': (-1+8*.5**2, 8-1-3),
            'iterasi-nilai': (1+.75*2, 4-2),
            'perbaikan-kebijakan': (1/(1-.5), 1/(1-.8)-3),
            'model-transisi': (.6*5-.4*3, 2/10),
            'q-learning': (2+.5*(1+.8*5-2), 1+.8*5-2),
            'epsilon-greedy': (1-.4+.4/4, .2/4),
            'bfs': (2**3,len(range(1,6))),
            'dfs': (len([1,2,4,8]),1+7+1),
            'ucs': (1+3,3+2-1),
            'greedy-search': (1+6,1+9-(3+2)),
            'a-star': (3+2,min(1+8,3+2)),
            'hill-climbing': (len([4,5,6])-1,9-6),
            'simulated-annealing': (100*exp(0),-4/2),
            'minimax': tuple(max(min(4,7),min(v,8)) for v in (6,10)),
            'alpha-beta': (2+1,4-4),
            'pewarnaan-graf': (3**3,4*3*2),
            'konsistensi-busur': (sum(i<4 for i in range(1,6)),sum(i>=2 for i in range(1,6))),
            'pembaruan-bayes': (200*.9,800*.1),
            'seleksi-roulette': (100*6/12,100*2/10),
            'pindah-silang': (8-1,('11110000'[:3]+'00001111'[3:]).count('1')),
            'mutasi-bit': (8*.5,(1-0)**8),
            'pso': (1+.25*4,4+1+.25*4),
            'aco': (100*3/4,100/1.25),
            'abc': (6-(6-2),(6-.5*(6-2)-3)**2),
            'himpunan-kabur': ((23-15)/10,1-(35-32)/10),
            'mamdani': (min(.9,.6),min(.8,.3)),
            'defuzzifikasi': ((20+2*50)/3,(20+80)/2),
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

    def test_panel_citations(self):
        from introductions import CONTENT
        for item in CATALOG:
            slug = item['slug']
            html = (ROOT / slug / 'index.html').read_text()
            panels = re.findall(r'<!-- concept:start -->(.*?)<!-- concept:end -->', html, re.S)
            self.assertEqual(len(panels), len(CONTENT[slug]))
            for heading, text, *urls in CONTENT[slug].values():
                from html import escape
                matching = [p for p in panels if f'<h2>{escape(heading)}</h2>' in p]
                self.assertEqual(len(matching), 1, slug)
                numbers = re.findall(r'class="citation" href="#ref-(\d+)"', matching[0])
                self.assertTrue(numbers, (slug, heading))
                self.assertEqual([item['references'][int(n)-1] for n in numbers],
                                 list(dict.fromkeys(urls)), (slug, heading))
                for n in numbers:
                    self.assertEqual(html.count(f'id="ref-{n}"'), 1)
                self.assertTrue(text.strip())

    def test_glossary_and_question_quality(self):
        from glossary import TERMS
        from math import isfinite
        self.assertEqual(len(TERMS), len({e['term'].casefold() for e in TERMS}))
        for entry in TERMS:
            self.assertIn(entry['topic'], TITLES)
            self.assertTrue(all(entry[field].strip() for field in ('term','english','definition')))
        for t in CATALOG:
            seen = set()
            for key in ('questions','choices','cases','calculations'):
                for question, *answers, explanation in t[key]:
                    prompt = question.casefold().strip()
                    self.assertTrue(prompt and explanation.strip(), t['slug'])
                    self.assertNotIn(prompt, seen, t['slug'])
                    seen.add(prompt)
                    if key == 'calculations':
                        self.assertTrue(isfinite(answers[0]))
                    if key in ('choices','cases'):
                        options, correct = answers
                        unique = {o.strip().casefold() for o in options}
                        self.assertNotIn('', unique)
                        self.assertEqual(len(unique), len(options))
                        self.assertIn(correct, range(len(options)))
            self.assertEqual(len(seen), 8, t['slug'])
