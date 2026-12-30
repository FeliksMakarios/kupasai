const {ExploreModels:M}=require('../assets/js/explore-models.js');
const assert=require('node:assert/strict');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
assert.equal(M.regression([]),null);
const linear=M.regression([1,2,4].map(x=>({x,y:2*x+1})));
close(linear.slope,2);close(linear.intercept,1);close(linear.mse,0);
const vertical=M.regression([{x:1,y:1},{x:1,y:5}]);
assert.equal(vertical.unique,false);close(vertical.mse,4);
const points=[0,1,2,7,8,9,15].map(x=>({x,y:0,label:+(x>5)}));
const c=M.classify(points,3);
assert.equal(c.knn(points[0]),0);assert.equal(c.knn(points[4]),1);
assert(c.logistic(points[0])<.5&&c.logistic(points[5])>.5);
assert.equal(M.classify(points.slice(0,2),7).count,2);
assert.deepEqual(M.dbscan(points,1).labels,[0,0,0,1,1,1,-1]);
assert.equal(M.kmeans([points[0],points[0]],3).centers.length,1);
const k=M.kmeans(points.slice(0,6),2);
assert.deepEqual(k.centers,[{x:1,y:0},{x:8,y:0}]);
const n={inputs:[1,2],layers:1,width:1,activation:'relu',params:{'1/0/0':1,'1/1/0':2,'1/-1/0':-1,'2/0/0':.5,'2/-1/0':-2}};
close(M.network(n).output,.5);
n.params['2/0/0']=1;
close(M.network(n).output,1/(1+Math.exp(-2)));
for(let l=1;l<=3;l++)for(let w=1;w<=5;w++){
  const {edges,output}=M.network({...n,layers:l,width:w});
  assert.equal(edges.length,3*w+(l-1)*w*(w+1)+w+1);
  assert(output>=0&&output<=1);
}
const nodes=[{x:0,y:0},{x:1,y:2},{x:2,y:2},{x:4,y:4}],edges=[[0,3,9],[0,1,1],[1,2,1],[2,3,2]];
assert.equal(M.search(nodes,edges,0,3,'BFS').cost,9);
assert.equal(M.search(nodes,edges,0,3,'UCS').cost,4);
assert.equal(M.search(nodes,edges,0,3,'A*').cost,4);
assert.equal(M.search(nodes,[],0,3,'DFS').cost,null);
assert.equal(M.search(nodes,[],1,1,'Greedy').cost,0);
// Compare weighted search to all-pairs shortest distances for every subgraph.
const all=[...edges,[0,2,6],[1,3,1]];
for(let mask=0;mask<64;mask++){
  const subset=all.filter((_,i)=>mask&(1<<i));
  const D=nodes.map((_,i)=>nodes.map((_,j)=>i===j?0:Infinity));
  for(const [a,b,w] of subset)D[a][b]=D[b][a]=w;
  for(let k=0;k<4;k++)for(let i=0;i<4;i++)for(let j=0;j<4;j++)D[i][j]=Math.min(D[i][j],D[i][k]+D[k][j]);
  for(const mode of ['UCS','A*'])for(let a=0;a<4;a++)for(let b=0;b<4;b++)
    assert.equal(M.search(nodes,subset,a,b,mode).cost??Infinity,D[a][b]);
}
console.log('Exploration: models, 15 architectures and 2048 weighted search results passed.');
