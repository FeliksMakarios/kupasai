/* Pure calculations shared by the interactive workbenches and their tests. */
(function(root){
  'use strict';
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const mean=a=>sum(a)/a.length;
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const sigmoid=z=>1/(1+Math.exp(-z));
  function regression(points){
    if(!points.length)return null;
    const x=mean(points.map(p=>p.x)),y=mean(points.map(p=>p.y));
    const variance=sum(points.map(p=>(p.x-x)**2));
    const slope=variance?sum(points.map(p=>(p.x-x)*(p.y-y)))/variance:0;
    const intercept=y-slope*x;
    const mse=m=>mean(points.map(p=>(p.y-y-m*(p.x-x))**2));
    return {slope,intercept,y,unique:variance>0,mse:mse(slope),baseline:mse(0)};
  }
  function classify(points,k){
    if(!points.length)return null;
    const features=p=>[(p.x-5)/5,(p.y-5)/5,1];
    const weights=[0,0,0],rows=points.map(features);
    const predict=row=>sigmoid(sum(row.map((z,i)=>z*weights[i])));
    for(let step=0;step<160;step++){
      const errors=rows.map((r,i)=>predict(r)-points[i].label);
      for(let j=0;j<3;j++)weights[j]-=.6*mean(rows.map((r,i)=>r[j]*errors[i]));
    }
    const logistic=p=>predict(features(p));
    const count=Math.min(points.length,k);
    function knn(p){
      const nearest=points.map(q=>({d:dist(p,q),label:q.label})).sort((a,b)=>a.d-b.d).slice(0,count);
      return mean(nearest.map(q=>q.label));
    }
    return {knn,logistic,count};
  }
  function kmeans(points,k){
    const centers=points.slice(0,1);
    while(centers.length<k&&centers.length<points.length){
      const gaps=points.map(p=>Math.min(...centers.map(c=>dist(c,p))));
      const gap=Math.max(...gaps);
      if(!gap)break;
      centers.push(points[gaps.indexOf(gap)]);
    }
    let labels=[];
    for(let i=0;i<100;i++){
      const next=points.map(p=>{
        const d=centers.map(c=>dist(c,p));
        return d.indexOf(Math.min(...d));
      });
      if(next.every((id,j)=>id===labels[j]))break;
      labels=next;
      centers.forEach((_,id)=>{
        const members=points.filter((p,j)=>labels[j]===id);
        if(members.length)centers[id]={x:mean(members.map(p=>p.x)),y:mean(members.map(p=>p.y))};
      });
    }
    return {centers,labels};
  }
  function dbscan(points,eps,min=3){
    const near=points.map(p=>points.flatMap((q,i)=>dist(p,q)<=eps+1e-10?[i]:[]));
    const labels=points.map(()=>-1);
    let n=0;
    near.forEach((neighbors,i)=>{
      if(labels[i]>=0||neighbors.length<min)return;
      const queue=[i];labels[i]=n;
      for(const j of queue)if(near[j].length>=min){
        for(const t of near[j])if(labels[t]===-1){labels[t]=n;queue.push(t);}
      }
      n++;
    });
    return {labels,n};
  }
  function network({inputs,layers,width,activation,params}){
    const values=[inputs],layout=[2,...Array(layers).fill(width),1],edges=[];
    for(let l=1;l<layout.length;l++){
      const outputs=[];
      for(let j=0;j<layout[l];j++){
        let z=0;
        for(let i=-1;i<layout[l-1];i++){
          const id=[l,i,j].join('/');
          const weight=params[id]??(i<0?.1:((l+i+j)%2?1:-.7));
          const input=i<0?1:values[l-1][i];
          z+=input*weight;
          edges.push({id,l,i,j,weight,input});
        }
        outputs.push(l===layout.length-1?sigmoid(z):activation==='relu'?Math.max(0,z):Math.tanh(z));
      }
      values.push(outputs);
    }
    return {edges,values,output:values.at(-1)[0]};
  }
  // Weighted undirected graph. Scale Euclidean distance so h(u) <= cost(u,v)+h(v).
  function search(nodes,edges,start,goal,mode){
    const scale=Math.min(...edges.map(([a,b,w])=>w/dist(nodes[a],nodes[b])).filter(Number.isFinite));
    const h=i=>Number.isFinite(scale)?scale*dist(nodes[i],nodes[goal]):0;
    const queue=[{path:[start],cost:0,score:0}],visited=[];
    while(queue.length){
      const {path,cost}=queue.shift(),v=path.at(-1);
      if(visited.includes(v))continue;
      visited.push(v);
      if(v===goal)return {path,cost,visited};
      const next=[];
      for(const [a,b,w] of edges){
        if(a!==v&&b!==v)continue;
        const u=v===a?b:a;
        if(visited.includes(u))continue;
        const g=cost+w;
        next.push({path:[...path,u],cost:g,score:mode==='UCS'?g:mode==='A*'?g+h(u):h(u)});
      }
      next.sort((a,b)=>a.path.at(-1)-b.path.at(-1));
      if(mode==='DFS')queue.unshift(...next);
      else queue.push(...next);
      if(!['BFS','DFS'].includes(mode))queue.sort((a,b)=>a.score-b.score);
    }
    return {visited,path:[],cost:null};
  }
  root.ExploreModels={regression,classify,kmeans,dbscan,network,search};
})(typeof window==='undefined'?module.exports:window);
