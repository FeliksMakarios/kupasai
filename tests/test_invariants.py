"""Independent checks of teaching claims and local resource integrity."""
import json
import math
import re
import unittest
from pathlib import Path
from html.parser import HTMLParser
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
def data(path):
    s=(ROOT/path/'data.js').read_text()
    start=re.search(r'(?:var|const|let)\s+\w+\s*=\s*',s).end()
    return json.JSONDecoder().raw_decode(s[start:])[0]
class Tags(HTMLParser):
    def __init__(self,s):
        super().__init__();self.tags=[];self.feed(s)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
class Site(unittest.TestCase):
    def test_pages_and_assets(self):
        pages=[p for p in ROOT.glob('**/index.html') if 'node_modules' not in p.parts];self.assertEqual(len(pages),2*len(json.loads((ROOT/"assets/lessons.json").read_text()))+6+len(json.loads((ROOT/"scripts/fields.json").read_text())))
        for p in pages:
            s=p.read_text();tags=Tags(s).tags
            self.assertIn('href="/progres/"',s.split("</nav>")[0],str(p))
            self.assertEqual(s.split("</nav>")[0].count(">Beranda</a>"),1,str(p))
            self.assertEqual('href="/" aria-current="page">Beranda' in s,p==ROOT/'index.html',str(p))
            ids=[a['id'] for t,a in tags if 'id' in a]
            self.assertEqual(len(ids),len(set(ids)),str(p))
            for tag,a in tags:
                for attr in ['src','href']:
                    url=a.get(attr,'').split('#')[0].split('?')[0]
                    if not url or ':' in url or url.startswith('//'):continue
                    target=ROOT/url.removeprefix('/') if url.startswith('/') else p.parent/url
                    self.assertTrue(target.exists(),f'{p.relative_to(ROOT)}: {url}')
            if (p.parent/'viz.js').exists():
                self.assertNotIn('id="reflection"',s,str(p))
                self.assertIn('/laboratorium/',s,str(p))
    def test_backprop_finite_differences(self):
        d=data('ml-lanjut/backprop-visualizer');x=np.array(d['x']);w=np.array(d['W01_initial']);v=np.array(d['W12_initial']);t=d['target'];eps=1e-6
        def loss(w,v):return .5*(np.maximum(x@w,0)@v-t)**2
        for original,final,which in [(w,np.array(d['W01_final']),0),(v,np.array(d['W12_final']),1)]:
            for ix in np.ndindex(original.shape):
                plus=original.copy();minus=original.copy();plus[ix]+=eps;minus[ix]-=eps
                grad=((loss(plus,v)-loss(minus,v)) if which==0 else (loss(w,plus)-loss(w,minus)))/(2*eps)
                self.assertAlmostEqual(final[ix],original[ix]-d['alpha']*grad,places=6)
        for step in d['steps'][:7]:np.testing.assert_allclose(step['W12'],v)
    def test_recurrent_finite_differences(self):
        d=data('nlp/rnn')['gradient_data'];eps=1e-6
        f=1/(1+math.exp(-2));i=1/(1+math.exp(1));o=1/(1+math.exp(-1))
        for n,curves in d.items():
            n=int(n)
            def run(h,c):
                for _ in range(n):h=math.tanh(.1+.7*h);c=f*c+i*math.tanh(.1)
                return h,o*math.tanh(c)
            self.assertAlmostEqual(curves['rnn'][-1],(run(eps,.2)[0]-run(-eps,.2)[0])/(2*eps),places=7)
            self.assertAlmostEqual(curves['lstm'][-1],(run(0,.2+eps)[1]-run(0,.2-eps)[1])/(2*eps),places=7)
            self.assertEqual(len(curves['rnn']),n+1)
    def test_iou(self):
        d=data('ml-lanjut/object-detection')['iou'];a=d['groundTruth']
        for p in d['presets']:
            b=p['box'];inter=max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
            union=(a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-inter
            self.assertAlmostEqual(p['iou'],inter/union,places=7)
        self.assertEqual(d['presets'][2]['iou'],0)
    def test_true_labels(self):
        d=data('ml/naive-bayes')['titanic'];self.assertNotIn('samples',d);self.assertEqual(d['n_train']+d['n_test'],891)
        cm=np.array(d['confusion_matrix']);self.assertEqual(cm.sum(),d['n_test']);self.assertIn('train.csv',d['label_source'])
    def test_churn_aggregates_only(self):
        d=data("ml/churn-prediction")
        self.assertNotIn("samples",d)
        self.assertNotIn("customer_id",json.dumps(d))

    def test_search_cost(self):
        d=data('kecerdasan-komputasional/pemodelan-pencarian')
        def find(obj,key):
            if isinstance(obj,dict):
                if key in obj:return obj[key]
                for v in obj.values():
                    result=find(v,key)
                    if result is not None:return result
        self.assertEqual(find(d,'ucs')['jarak'],418);self.assertEqual(find(d,'bfs')['jarak'],450)
    def test_early_stopping(self):
        d=data('ml-lanjut/regularization');meta=d['earlyStopMeta']
        self.assertLessEqual(meta['bestEpoch'],meta['stoppedAt'])
        self.assertEqual(len(d['repeats']),3)
if __name__=='__main__':unittest.main()
class Publishing(unittest.TestCase):
    def test_seo_tags_and_sitemap(self):
        pages=sorted(p for p in ROOT.glob('**/index.html') if 'node_modules' not in p.parts)
        sitemap=(ROOT/'sitemap.xml').read_text()
        for p in pages:
            s=p.read_text();rel=p.parent.relative_to(ROOT).as_posix()
            url='https://naturalis-lingua.github.io/'+('' if rel=='.' else rel+'/')
            self.assertEqual(s.count('<meta name="description"'),1,rel)
            self.assertIn(f'<link rel="canonical" href="{url}">',s)
            self.assertIn(f'<loc>{url}</loc>',sitemap)
            image=re.search(r'<meta property="og:image" content="https://naturalis-lingua.github.io/([^"]+)"',s)
            self.assertTrue(image and (ROOT/image[1]).exists(),rel)
            self.assertEqual(s.count('<main'),1,rel)
    def test_not_found_page(self):
        s=(ROOT/'404.html').read_text()
        self.assertIn('noindex',s)
        for tag,a in Tags(s).tags:
            url=a.get('src',a.get('href','')).split('#')[0]
            if url.startswith('/'):self.assertTrue((ROOT/url.removeprefix('/')).exists(),url)
class Maintenance(unittest.TestCase):
    def test_manifest(self):
        m=json.loads((ROOT/'site.webmanifest').read_text())
        for k in ['name','short_name','description','lang','start_url','scope','icons']:self.assertIn(k,m)
        self.assertEqual(m['start_url'],'/');self.assertEqual(m['scope'],'/')
    def test_shared_scripts_and_paths(self):
        for p in [p for p in ROOT.glob('**/*.html') if 'node_modules' not in p.parts]:
            s=p.read_text();rel=p.relative_to(ROOT)
            self.assertNotRegex(s,r'(src|href)="\.\./',str(rel))
            if 'learning.js' in s:self.assertIn('learning.js" defer',s,str(rel))
            if (p.parent/'viz.js').exists():
                self.assertIn('<noscript>',s,str(rel))
                self.assertNotIn('tab-btn',(p.parent/'viz.js').read_text(),str(rel))
                if 'class="tab-btn' in s:self.assertLess(s.index('assets/js/tabs.js'),s.index('src="viz.js"'),str(rel))
                themed='data-theme' in (p.parent/'viz.js').read_text()
                self.assertEqual(themed,'data-theme-aware' in s,str(rel))

class AuditRegressions(unittest.TestCase):
    def test_churn_threshold_confusion_matrices(self):
        d=data('ml/churn-prediction')
        for model in ['lr','rf']:
            previous=None
            for row in d['evaluation'][model]:
                matrix=np.array(row['matrix'])
                self.assertEqual(matrix.sum(),d['n_test'])
                self.assertTrue((matrix>=0).all())
                self.assertEqual(matrix[1].sum(),400)
                predicted=matrix[:,1].sum()
                if previous is not None:self.assertLessEqual(predicted,previous)
                previous=predicted
            tn,fp,fn,tp=np.array(d['evaluation'][model][50]['matrix']).ravel()
            self.assertAlmostEqual(tp/(tp+fp),d['metrics_'+model]['precision'],places=4)
            self.assertAlmostEqual(tp/(tp+fn),d['metrics_'+model]['recall'],places=4)
    def test_catalogue_complete(self):
        catalogue=json.loads((ROOT/'assets/lessons.json').read_text())
        fields=json.loads((ROOT/'scripts/fields.json').read_text())
        self.assertEqual([d['slug'] for d in catalogue],sum(fields.values(),[]))
        self.assertEqual(len({d['slug'] for d in catalogue}),len(catalogue))
        self.assertGreaterEqual(len(catalogue),160)
        self.assertTrue(all(len(group)>=20 for group in fields.values()))
        for item in catalogue:
            self.assertTrue((ROOT/item['slug']/'index.html').exists())
            self.assertEqual(len(item['questions']),2)
            for question,answer,explanation in item['questions']:
                self.assertIsInstance(answer,bool)
                self.assertTrue(question and explanation)
            self.assertEqual(len(item['cases']),2)
            self.assertEqual(len(item['calculations']),2)
            for question,options,correct,explanation in item['cases']:
                self.assertTrue(question and explanation)
                self.assertEqual(len(set(options)),2)
                self.assertIn(correct,range(len(options)))
            for question,value,solution in item['calculations']:
                self.assertTrue(question and solution)
                self.assertIsInstance(value,(int,float))
            for page in ['index.html','laboratorium/index.html']:
                self.assertEqual((ROOT/item['slug']/page).read_text().count('class="foundation"'),1)
            self.assertEqual(len(item['choices']),2)
            for question,options,correct,explanation in item['choices']:
                self.assertTrue(question and explanation)
                self.assertGreaterEqual(len(options),3);self.assertEqual(len(set(options)),len(options))
                self.assertIn(correct,range(len(options)))
        # The right answer must not sit in the same position throughout the catalogue.
        positions={c[2] for item in catalogue for c in item['choices']}
        self.assertGreaterEqual(len(positions),3)

class ExtendedExperiments(unittest.TestCase):
    def test_kmeans_centroids_and_inertia(self):
        d=data('ml/clustering');points=np.array([[f['durasi'],f['jarak']] for f in d['flights']],dtype=float)
        self.assertEqual(len(d['experiments']),24)
        for experiment in d['experiments']:
            x=(points-np.array(d['scaler']['mean']))/np.array(d['scaler']['scale']) if experiment['scaled'] else points
            centers=np.array(experiment['centers']);dist=((x[:,None,:]-centers[None,:,:])**2).sum(axis=2)
            labels=np.array(experiment['labels']);chosen=dist[np.arange(len(x)),labels]
            np.testing.assert_allclose(chosen,dist.min(axis=1),atol=1e-6)
            self.assertAlmostEqual(chosen.sum(),experiment['inertia'],places=5)
            self.assertTrue(-1<=experiment['silhouette']<=1)
    def test_heldout_glyph_metrics(self):
        d=data('kecerdasan-komputasional/jaringan-syaraf-tiruan')['backprop']
        self.assertEqual(d['nTrain'],20);self.assertEqual(d['nTest'],200)
        self.assertEqual(d['testSeed'],2026)
        for score in d['akurasiTest'].values():self.assertTrue(0<=score<=1)
    def test_structured_learning_resources(self):
        from PIL import Image
        catalogue=json.loads((ROOT/'assets/lessons.json').read_text())
        for entry in catalogue:
            slug=entry['slug'];html=(ROOT/slug/'index.html').read_text()
            blocks=re.findall(r'<script type="application/ld\+json">(.*?)</script>',html)
            self.assertEqual(len(blocks),1)
            self.assertEqual(json.loads(blocks[0])['@type'],'LearningResource')
            with Image.open(ROOT/'assets/img'/('og-'+slug.replace('/','-')+'.png')) as image:self.assertEqual(image.size,(1200,630))

class LearningSpaces(unittest.TestCase):
    def test_companion_spaces(self):
        for topic in json.loads((ROOT/'assets/lessons.json').read_text()):
            slug=topic['slug'];visual=(ROOT/slug/'index.html').read_text();lab=(ROOT/slug/'laboratorium/index.html').read_text()
            self.assertEqual(visual.count('class="concept-intro"'),max(1,visual.count('role="tabpanel"')),slug)
            self.assertEqual(visual.count('class="worked-example"'),visual.count('class="concept-intro"'),slug)
            self.assertNotIn('concept-checks',visual)
            self.assertNotIn('learning-aid:start',visual)
            self.assertIn('id="reflection"',lab)
            self.assertNotIn('src="viz.js"',lab)
            self.assertEqual(len([a for t,a in Tags(lab).tags if a.get('role')=='tab']),2)
            self.assertEqual(len([a for t,a in Tags(lab).tags if a.get('role')=='tabpanel']),2)
    def test_discovery_moved_to_tracks(self):
        home=(ROOT/'index.html').read_text();track=(ROOT/'trek-belajar/index.html').read_text()
        self.assertIn('href="/trek-belajar/">Mulai Belajar</a>',home);self.assertNotIn('topic-search',home)
        for audience in ['mahasiswa','pemula','praktisi']:self.assertIn('value="'+audience+'"',track)
class LayoutConsistency(unittest.TestCase):
    def test_every_page_has_one_footer(self):
        for p in [p for p in ROOT.glob('**/index.html') if 'node_modules' not in p.parts]:
            s=p.read_text();rel=str(p.relative_to(ROOT))
            self.assertEqual(s.count('<footer class="footer">'),1,rel)
            self.assertLess(s.index('</main>'),s.index('<footer'),rel)
    def test_descriptions_are_not_fallback_notices(self):
        for p in [p for p in ROOT.glob('**/index.html') if 'node_modules' not in p.parts]:
            for content in re.findall(r'(?:name="description"|property="og:description"|name="twitter:description") content="([^"]*)"',p.read_text()):
                self.assertNotIn('JavaScript diperlukan',content,str(p.relative_to(ROOT)))
                self.assertGreaterEqual(len(content),50,str(p.relative_to(ROOT)))
    def test_enrichment_topics_share_the_topic_layout(self):
        for slug in ['ml/evaluasi-model','ml-lanjut/optimizer','nlp/tokenisasi-indonesia','nlp/rag-berbukti','nlp/evaluasi-generatif']:
            s=(ROOT/slug/'index.html').read_text()
            for marker in ['class="page-header"','class="back-link">&larr; Kembali ke Daftar Topik','class="viz-layout"','id="lab-figure"']:self.assertIn(marker,s,slug)
            self.assertNotIn('id="lab-figure"',(ROOT/slug/'laboratorium/index.html').read_text(),slug)
