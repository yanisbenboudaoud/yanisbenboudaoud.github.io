// Scènes 3D des projets : le téléphone de maCANOPÉE et le robot. Puis l'inclinaison des photos.
'use strict';
{
const T=window.THREE,root=document.documentElement;
const calme=window.calme;
const sombre=()=>{const s=getComputedStyle(root).colorScheme;return s==='dark'||(s!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)};
const accent=()=>getComputedStyle(root).getPropertyValue('--c').trim()||'#2456e6';
const mat=(color,roughness=.5,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});

// L'image passe par fetch, pour que la 3D ait toujours le droit de la lire.
const texture=async(url,R)=>{
  const b=await createImageBitmap(await (await fetch(url)).blob()),c=document.createElement('canvas');
  c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t;
};

// Base commune : une scène qui ne tourne que lorsqu'on la voit.
function scene(canvas,champ){
  const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(champ,1,.1,100);
  S.add(new T.HemisphereLight(0xffffff,0x99958c,2.1));
  const sun=new T.DirectionalLight(0xffffff,2.4);sun.position.set(-4,9,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8});S.add(sun);
  return{R,S,cam};
}
function animer(canvas,R,cadre,pas){
  let last=0;
  const boucle=t=>{const dt=Math.min((t-last)/1000,.05);last=t;pas(dt)};
  new ResizeObserver(()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cadre(w/h);pas(0,true)}).observe(canvas);
  new IntersectionObserver(l=>R.setAnimationLoop(l.at(-1).isIntersecting?boucle:null)).observe(canvas);
}
// On prépare la scène seulement quand le projet est ouvert et proche de l'écran.
function pret(bloc,faire){
  if(!bloc||!T)return;
  const io=new IntersectionObserver(async l=>{
    // Sans animations, on garde les images simples et on ne prépare pas la 3D.
    if(!l.at(-1).isIntersecting||calme.matches)return;io.disconnect();removeEventListener('animations',revoir);
    try{await faire(bloc,bloc.querySelector('canvas'));
      bloc.querySelector('canvas').addEventListener('webglcontextlost',()=>bloc.hidden=true);
    }catch(x){console.error(x);bloc.hidden=true}
  },{rootMargin:'600px'});
  const revoir=()=>{io.unobserve(bloc.nextElementSibling);io.observe(bloc.nextElementSibling)};
  addEventListener('animations',revoir);revoir();
}
const glisser=(canvas,bouge,clic)=>{
  let de=null,loin=0;
  canvas.onpointerdown=e=>{de=e.clientX;loin=0;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{if(de!==null){loin+=Math.abs(e.clientX-de);bouge(e.clientX-de);de=e.clientX}};
  canvas.onpointerup=()=>{if(de!==null&&loin<6)clic?.();de=null};
  canvas.onpointercancel=()=>de=null;
};

pret(document.getElementById('tel3d'),async(bloc,canvas)=>{
  const {R,S,cam}=scene(canvas,26),tel=new T.Group();S.add(tel);
  const bts=[...bloc.querySelectorAll('.ecrans [data-f]')],tx=await Promise.all(bts.map(b=>texture(b.dataset.f,R)));
  const H=4,L=H*373/814,B=.09;
  const arrondi=(w,h,r)=>{const s=new T.Shape(),x=w/2,y=h/2;
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);
    s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s};
  const piece=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;tel.add(o);return o};
  const coque=mat(0x1b1d20,.35,.5),cote=mat(accent(),.35,.25);
  const corps=new T.ExtrudeGeometry(arrondi(L+B*2,H+B*2,.34),{depth:.2,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:4,curveSegments:16});
  piece(corps,cote,0,0,-.13);
  // Façade noire, puis l'écran.
  piece(new T.ShapeGeometry(arrondi(L+B*2,H+B*2,.34),16),coque,0,0,.124);
  const g=new T.ShapeGeometry(arrondi(L,H,.26),16),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/L+.5,p.getY(i)/H+.5);
  const ecran=piece(g,new T.MeshBasicMaterial({map:tx[0],toneMapped:false}),0,0,.13);ecran.castShadow=false;
  // Boutons sur le côté, et appareil photo derrière.
  const cube=new T.BoxGeometry(1,1,1);
  for(const [x,y,h] of[[1,.7,.55],[-1,.9,.32],[-1,.45,.32]])piece(cube,coque,x*(L/2+B+.05),y,-.03).scale.set(.05,h,.09);
  piece(new T.ExtrudeGeometry(arrondi(.75,.75,.2),{depth:.05,bevelEnabled:false,curveSegments:10}),coque,L/2-.36,H/2-.36,-.23);
  for(const [x,y] of[[-.16,.16],[.16,-.16]]){const o=piece(new T.CylinderGeometry(.13,.13,.06,24),mat(0x3b4046,.2,.6),L/2-.36+x,H/2-.36+y,-.25);o.rotation.x=Math.PI/2}
  const sol=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.18}));sol.rotation.x=-Math.PI/2;sol.position.y=-2.55;sol.receiveShadow=true;S.add(sol);

  // Changer d'écran : le téléphone fait un tour, et l'image change quand on voit son dos.
  let n=0,tour=0,vire=0,rx=.02,ry=-.2,vx=rx,vy=ry,main=0,t=0,sale=true;
  const choisir=i=>{
    if(i===n&&!vire)return;n=i;bts.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
    if(calme.matches){ecran.material.map=tx[n];sale=true}else if(!vire){vire=1;tour=0}
  };
  bts.forEach((b,i)=>b.onclick=()=>choisir(i));
  glisser(canvas,d=>{main+=d*.01;sale=true},()=>choisir((n+1)%tx.length));
  bloc.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||calme.matches)return;const r=canvas.getBoundingClientRect();
    vy=Math.max(-.24,Math.min(.24,((e.clientX-r.left)/r.width-.5)*.45));vx=Math.max(-.08,Math.min(.08,((e.clientY-r.top)/r.height-.5)*.16))});
  addEventListener('animations',()=>{if(calme.matches){vire=tour=0;ecran.material.map=tx[n];vx=.02;vy=-.2}sale=true});
  bloc.addEventListener('pointerleave',()=>{vx=.02;vy=-.2;main=Math.round(main/(Math.PI*2))*Math.PI*2});
  new MutationObserver(()=>{cote.color.set(accent());sale=true}).observe(root,{attributes:true,attributeFilter:['style']});
  bloc.hidden=false;
  animer(canvas,R,a=>{cam.aspect=a;const d=Math.max(10.6,5.8/a);cam.position.set(0,.2,d);cam.lookAt(0,-.08,0);cam.updateProjectionMatrix()},(dt,force)=>{
    if(calme.matches&&!sale&&!force)return;sale=false;
    t+=dt;const k=Math.min(1,dt*6);rx+=(vx-rx)*k;ry+=(vy+main-ry)*k;
    if(vire){tour=Math.min(1,tour+dt/.9);if(tour>.42)ecran.material.map=tx[n];if(tour===1)vire=tour=0}
    const e=tour*tour*(3-2*tour);
    tel.rotation.set(calme.matches?vx:rx,(calme.matches?vy+main:ry)+e*Math.PI*2,0);
    tel.position.y=calme.matches?0:Math.sin(t*1.3)*.06;
    R.render(S,cam);
  });
});

pret(document.getElementById('rob3d'),async(bloc,canvas)=>{
  const {R,S,cam}=scene(canvas,28),monde=new T.Group();S.add(monde);
  const E=.01,px=x=>(x-720)*E,pz=y=>(y-360)*E;
  const cube=new T.BoxGeometry(1,1,1);
  const plan=new T.Mesh(new T.PlaneGeometry(14.4,7.2),new T.MeshStandardMaterial({map:await texture(bloc.nextElementSibling.querySelector('img').getAttribute('src'),R),roughness:.9}));
  plan.rotation.x=-Math.PI/2;plan.receiveShadow=true;monde.add(plan);
  const table=new T.Mesh(cube,mat(0xc9cccd,.8));table.scale.set(14.4,.2,7.2);table.position.y=-.11;table.receiveShadow=true;monde.add(table);

  // Le robot : un châssis, deux roues, une carte électronique et un capteur de distance à l'avant (+z).
  const rob=new T.Group();rob.scale.setScalar(1.25);monde.add(rob);
  const pose=(g,m,x,y,z,s)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);if(s)o.scale.set(...s);o.castShadow=true;rob.add(o);return o};
  const chassis=mat(accent(),.4),noir=mat(0x1d1f22,.6),lampe=new T.MeshStandardMaterial({color:0x2bd46a,emissive:0x2bd46a,emissiveIntensity:1.2});
  pose(cube,chassis,0,.24,0,[.62,.2,.9]);
  pose(cube,mat(0x1e7a46,.6),0,.39,-.08,[.5,.05,.6]);
  pose(cube,noir,-.08,.44,-.1,[.2,.06,.3]);pose(cube,mat(0xe8e8e8,.6),.14,.46,.06,[.12,.1,.16]);
  pose(cube,noir,0,.42,.38,[.44,.2,.06]);
  const oeil=new T.CylinderGeometry(.075,.075,.08,20),gris=mat(0xc3c8cc,.3,.4);
  for(const x of[-.12,.12])pose(oeil,gris,x,.42,.44).rotation.x=Math.PI/2;
  const led=pose(new T.SphereGeometry(.05,14,10),lampe,-.18,.46,-.32);
  // Les cinq capteurs de ligne, juste au-dessus du sol.
  for(let i=-2;i<=2;i++)pose(cube,noir,i*.11,.08,.5,[.07,.08,.08]);
  pose(cube,noir,0,.13,.5,[.6,.03,.12]);
  const roue=new T.CylinderGeometry(.23,.23,.12,28),jante=new T.BoxGeometry(.13,.3,.06);
  const roues=[-1,1].map(c=>{const g=new T.Group();g.position.set(c*.38,.23,-.12);const a=new T.Mesh(roue,noir);a.rotation.z=Math.PI/2;a.castShadow=true;g.add(a,new T.Mesh(jante,gris));rob.add(g);return g});

  // Trajet sur le plan, en pixels de l'image : [x, y, message].
  const but=()=>{if(!pres)return 0;rob.getWorldPosition(ici);return Math.max(-3.6,Math.min(3.6,ici.x))};
  const PL=[517,652,787,921],HAUT=135,BAS=585,Y=425;
  const trajet=(de,a)=>[[PL[de],Y,'Il quitte sa place'],[PL[de],BAS,'Il suit la ligne'],[135,BAS,'Couloir ouest'],[135,HAUT,'Il suit la ligne'],
    ...[[315,'A'],[585,'B'],[855,'C'],[1125,'D']].flatMap(([x,l])=>[[x,HAUT,'Local '+l],[x,285,'Local '+l],[x,HAUT,'Il suit la ligne']]),
    [1305,HAUT,'Couloir est'],[1305,BAS,'Il suit la ligne'],[PL[a],BAS,'Il se stationne'],[PL[a],Y,'Mission terminée']];
  const bts=[...bloc.querySelectorAll('.places button')],dit=bloc.querySelector('output');
  let place=1,cible=2,route=null,k=0,d=0,cap=0,sale=true,tourne=0,vueY=0;
  const dire=t=>{if(dit.dataset.t!==t)dit.dataset.t=dit.textContent=t};
  const marque=()=>bts.forEach((b,i)=>b.setAttribute('aria-pressed',i===cible));
  const poser=(x,y)=>rob.position.set(px(x),.02,pz(y));
  const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
  const partir=()=>{
    marque();sale=true;
    if(calme.matches){place=cible;poser(PL[place],Y);cap=Math.PI;dire('Mission terminée');return}
    route=trajet(place,cible);k=0;d=0;dire(route[0][2]);
  };
  bts.forEach((b,i)=>b.onclick=()=>{
    cible=i;
    // En pleine mission, seule la fin du trajet change, sauf s'il se stationne déjà.
    if(route&&k<route.length-3){marque();const f=trajet(place,cible);route.splice(-2,2,...f.slice(-2))}
    else if(route){marque();route.suite=true}
    else partir();
  });
  glisser(canvas,e=>{vueY=Math.max(-.9,Math.min(.9,vueY+e*.006));sale=true});
  poser(PL[place],Y);cap=Math.PI;marque();
  new MutationObserver(()=>{chassis.color.set(accent());sale=true}).observe(root,{attributes:true,attributeFilter:['style']});
  bloc.hidden=false;
  // Si on arrête les animations en route, le robot est tout de suite à sa place.
  addEventListener('animations',()=>{if(calme.matches&&route){route=null;partir()}sale=true});
  // La première mission part quand on voit bien la scène.
  const io=new IntersectionObserver(l=>{if(l.at(-1).intersectionRatio<.45)return;io.disconnect();if(!calme.matches&&!route)partir()},{threshold:[.5]});io.observe(canvas);

  // Sur un petit écran, la caméra se rapproche et suit le robot.
  const VIT=330,ici=new T.Vector3();let t=0,ou=0,pres=false;
  animer(canvas,R,a=>{cam.aspect=a;pres=a<1.5;const z=pres?17:Math.max(17,36.5/a);cam.position.set(ou,z*.62,z*.8);cam.lookAt(ou,.1,.25);cam.updateProjectionMatrix()},(dt,force)=>{
    t+=dt;const bougeVue=Math.abs(vueY-tourne)>.0005;tourne+=(vueY-tourne)*Math.min(1,dt*7||1);
    if(route){
      const A=route[k],B=route[k+1];let v=angle(A,B)-cap;v=Math.atan2(Math.sin(v),Math.cos(v));
      if(Math.abs(v)>.02){const w=Math.sign(v)*Math.min(Math.abs(v),dt*6);cap+=w;roues[0].rotation.x-=w*1.6;roues[1].rotation.x+=w*1.6}
      else{
        cap=angle(A,B);const L=Math.hypot(B[0]-A[0],B[1]-A[1]);d=Math.min(L,d+VIT*dt);
        poser(A[0]+(B[0]-A[0])*d/L,A[1]+(B[1]-A[1])*d/L);roues.forEach(r=>r.rotation.x+=VIT*dt*E/.23);
        if(d>=L){k++;d=0;dire(route[k][2]);
          if(k===route.length-1){place=PL.indexOf(route[k][0]);const s=route.suite;route=null;if(s&&place!==cible)partir()}}
      }
    }else if(!sale&&!force&&!bougeVue&&Math.abs(but()-ou)<.01)return;
    ou+=(but()-ou)*(calme.matches||force?1:Math.min(1,dt*3));cam.position.x=ou;cam.lookAt(ou,.1,.25);
    sale=false;
    lampe.emissiveIntensity=route?.4+1.4*(Math.sin(t*9)>0):1.2;
    rob.rotation.y=cap;monde.rotation.y=tourne;R.render(S,cam);
  });
});

// Trajet d'un don : l'auteur remplit la fiche, le réviseur la retourne, l'auteur la corrige, puis elle est approuvée et enregistrée.
pret(document.getElementById('don3d'),async(bloc,canvas)=>{
  const {R,S,cam}=scene(canvas,28),monde=new T.Group();S.add(monde);
  const cube=new T.BoxGeometry(1,1,1),rond=new T.CylinderGeometry(1,1,1,48);
  const M={a:mat(accent(),.45),socle:mat(0xffffff,.8),gris:mat(0xaeb3b6,.7),noir:mat(0x24272a,.5),papier:mat(0xffffff,.75),orange:mat(0xf08a00,.5),vert:mat(0x1f9d55,.5)};
  const pose=(g,m,[x,y,z],[l,h,p],pere=monde)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(l,h,p);o.castShadow=o.receiveShadow=true;pere.add(o);return o};
  const sol=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.2}));sol.rotation.x=-Math.PI/2;sol.position.y=-.3;sol.receiveShadow=true;monde.add(sol);
  const X=[-4.4,0,4.4];
  X.forEach(x=>pose(cube,M.socle,[x,-.15,0],[3.2,.3,3]));
  // Les deux passages entre les postes.
  for(const x of[-2.2,2.2])for(const d of[-.33,0,.33])pose(cube,M.gris,[x+d,-.22,0],[.16,.08,.5]);

  // Poste de l'auteur : un ordinateur portable.
  const pc=new T.Group();pc.position.set(X[0],0,-.75);monde.add(pc);
  pose(cube,M.gris,[0,.05,.2],[1.7,.1,1],pc);
  const ecran=new T.Group();ecran.position.set(0,.1,-.3);ecran.rotation.x=-.22;pc.add(ecran);
  pose(cube,M.noir,[0,.6,0],[1.7,1.2,.08],ecran);pose(cube,M.a,[0,.6,.045],[1.52,1.02,.02],ecran);
  // Base de données : trois disques empilés.
  const base=new T.Group();base.position.set(X[2],0,-.35);monde.add(base);
  for(let i=0;i<3;i++){pose(rond,M.a,[0,.27+i*.56,0],[1.05,.44,1.05],base);if(i<2)pose(rond,M.noir,[0,.55+i*.56,0],[.96,.13,.96],base)}

  // La fiche : une feuille, un titre et quatre lignes. Ses signes sont posés dessus.
  const fiche=new T.Group();monde.add(fiche);
  pose(cube,M.papier,[0,0,0],[1.5,.05,1.9],fiche);
  const ligne=(m,z,l)=>{const g=new T.Group();g.position.set(-.58,.035,z);fiche.add(g);pose(cube,m,[l/2,0,0],[l,.03,.13],g);return g};
  const lignes=[ligne(M.a,-.68,.62),ligne(M.gris,-.32,1.1),ligne(M.gris,-.04,.9),ligne(M.gris,.24,1.1),ligne(M.gris,.52,.7)];
  const faute=lignes[3].children[0];
  const signe=m=>{const g=new T.Group();g.position.set(.5,.06,-.62);fiche.add(g);pose(rond,m,[0,0,0],[.34,.07,.34],g);return g};
  const oui=signe(M.vert),non=signe(M.orange);
  const trait=(g,x,z,l,r)=>{const o=pose(cube,M.papier,[x,.05,z],[l,.04,.08],g);o.rotation.y=r};
  trait(oui,-.1,.05,.2,-Math.PI/4);trait(oui,.06,-.01,.34,Math.PI/4);
  trait(non,.03,0,.34,0);trait(non,-.08,-.06,.2,Math.PI/4);trait(non,-.08,.06,.2,-Math.PI/4);
  // Le tampon du réviseur.
  const tampon=new T.Group();monde.add(tampon);
  pose(rond,M.noir,[0,.08,0],[.36,.16,.36],tampon);pose(rond,M.a,[0,.42,0],[.13,.55,.13],tampon);pose(new T.SphereGeometry(1,24,16),M.a,[0,.78,0],[.24,.24,.24],tampon);

  // Le temps du trajet, en secondes : [début, étape, message].
  const FIN=14.6,temps=[[0,0,"L'auteur remplit la fiche"],[2.4,1,'Le réviseur vérifie la fiche'],[5,1,'Une ligne est à corriger : la fiche est retournée'],[7.4,2,"L'auteur corrige la fiche"],[9.8,1,'Le réviseur vérifie la fiche'],[11,1,'La fiche est approuvée'],[12.6,3,'Le don est enregistré']];
  const entre=(t,a,b)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  const PENTE=.62,ZF=.55,YF=.72;
  const placer=t=>{
    // Trois allers et un retour, chacun en arc de cercle.
    const v=[entre(t,2.4,3.6),entre(t,6,7.2),entre(t,8.8,10),entre(t,12.2,13.4)];
    const x=mix(X[0],X[1],v[0]-v[1]+v[2])+(X[2]-X[1])*v[3],saut=v.reduce((s,q)=>s+Math.sin(Math.PI*q),0);
    fiche.position.set(x,YF+saut*1.1+v[3]*1.75,ZF-v[3]*.75);
    fiche.rotation.set(PENTE,0,-saut*.12*(v[1]>0&&v[1]<1?-1:1));
    lignes.forEach((l,i)=>l.scale.x=Math.max(.001,entre(t,.2+i*.4,.7+i*.4)));
    const mal=entre(t,5,5.3)*(1-entre(t,8,8.3));
    faute.material=mal>.5?M.orange:t>8.1?M.a:M.gris;lignes[3].scale.x*=1-.98*Math.sin(Math.PI*entre(t,7.5,8.5));
    non.scale.setScalar(Math.max(.001,entre(t,5,5.25)*(1-entre(t,8.2,8.5))));oui.scale.setScalar(Math.max(.001,entre(t,11,11.25)));
    // Le tampon descend perpendiculairement à la feuille, puis remonte.
    const bas=Math.max(Math.sin(Math.PI*entre(t,4.5,5.6)),Math.sin(Math.PI*entre(t,10.5,11.6))),h=mix(1.5,.06,bas**.7),c=Math.cos(PENTE),s=Math.sin(PENTE);
    tampon.position.set(X[1]+.5,YF+h*c+.62*s,ZF+h*s-.62*c);tampon.rotation.x=PENTE;
    base.scale.setScalar(1+.06*Math.sin(Math.PI*entre(t,13.2,13.9)));
  };
  const bts=[...bloc.querySelectorAll('.etapes button')],dit=bloc.querySelector('output'),etis=[...bloc.querySelectorAll('.eti')];
  const debuts=[0,2.4,7.4,12.1],poses=[2.3,5.3,8.7,FIN];
  let t=0,joue=false,vu=-1,vueY=0,tourne=0,sale=true;
  const dire=()=>{const i=temps.findLastIndex(q=>t>=q[0]);if(i===vu)return;vu=i;dit.textContent=temps[i][2];bts.forEach((b,k)=>b.setAttribute('aria-pressed',k===temps[i][1]))};
  bts.forEach((b,i)=>b.onclick=()=>{joue=!calme.matches;t=joue?debuts[i]:poses[i];sale=true;dire()});
  glisser(canvas,e=>{vueY=Math.max(-.6,Math.min(.6,vueY+e*.005));sale=true});
  const couleurs=()=>{const n=sombre();M.a.color.set(accent());M.socle.color.set(n?0x3a3d41:0xffffff);M.gris.color.set(n?0x7c8287:0xaeb3b6);M.noir.color.set(n?0x5c6166:0x24272a);sol.material.opacity=n?.5:.2;sale=true};
  new MutationObserver(couleurs).observe(root,{attributes:true,attributeFilter:['style','data-theme']});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change',couleurs);couleurs();
  dire();bloc.hidden=false;
  // Le trajet joue une fois quand on voit bien la scène. Chaque bouton le reprend à son étape.
  const io=new IntersectionObserver(l=>{if(l.at(-1).intersectionRatio<.45)return;io.disconnect();if(calme.matches){t=FIN;sale=true;dire()}else if(t===0)joue=true},{threshold:[.5]});io.observe(canvas);
  // Sur un petit écran, la caméra se rapproche et suit la fiche.
  addEventListener('animations',()=>{if(calme.matches&&joue){joue=false;t=FIN;dire()}sale=true});
  const p=new T.Vector3();let ou=0,pres=false;
  const but=()=>pres?Math.max(-2.9,Math.min(2.9,fiche.position.x)):0;
  animer(canvas,R,a=>{cam.aspect=a;pres=a<1.5;const z=pres?15:Math.max(14.5,27/a);cam.position.set(ou,z*.5,z*.87);cam.lookAt(ou,1,0);cam.updateProjectionMatrix();sale=true},(dt,force)=>{
    const bouge=Math.abs(vueY-tourne)>.0005;tourne+=(vueY-tourne)*Math.min(1,dt*7);
    if(joue){t=Math.min(FIN,t+dt);if(t===FIN)joue=false;dire()}else if(!sale&&!force&&!bouge&&Math.abs(but()-ou)<.01)return;
    sale=false;monde.rotation.y=tourne;placer(t);
    ou+=(but()-ou)*(calme.matches||force?1:Math.min(1,dt*3));cam.position.x=ou;cam.lookAt(ou,1,0);cam.updateMatrixWorld();R.render(S,cam);
    // Le nom de chaque poste reste devant son socle.
    etis.forEach((e,i)=>{p.set(X[i],-.3,1.6);monde.localToWorld(p);p.project(cam);
      const l=e.offsetWidth/2+4,w=canvas.clientWidth,x=(p.x+1)/2*w;
      e.style.visibility=x<l-24||x>w-l+24?'hidden':'';
      e.style.transform=`translate(${Math.max(l,Math.min(w-l,x))}px,${(1-p.y)/2*canvas.clientHeight+8}px) translateX(-50%)`});
  });
});

// Photos : l'inclinaison suit la souris.
if(matchMedia('(hover:hover)').matches)document.querySelectorAll('.duo button,.air button').forEach(b=>{
  const f=b.parentElement,st=b.style;
  f.addEventListener('pointermove',e=>{const r=f.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    st.setProperty('--ry',x*14+'deg');st.setProperty('--rx',-y*14+'deg');st.setProperty('--px',-x*5+'%');st.setProperty('--py',-y*5+'%')});
  f.addEventListener('pointerleave',()=>['--rx','--ry','--px','--py'].forEach(v=>st.removeProperty(v)));
});
}
