import * as T from '../vendor/three/three.module.min.js';

const TAU=2*Math.PI;
const stone=[0xd5b795,0xa7a19a,0x908289];
const ice=[0xb1cae4,0xe1d8c9,0xba8472];
const trojans=[0xa98f82,0xc19474,0x988479];

// Illustrative survey miniatures. The navigator owns their astronomical
// anchors. Individual rocks, spacing, colours and motion are artistic samples.
// Sizes and densities are exaggerated so these fields read on a phone.
function fragment(index){
 const geo=new T.IcosahedronGeometry(1,0);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  // Same deformation at shared corners keeps the faceted mesh closed.
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const scale=.89+.19*Math.sin(4*x+7*y-3*z+index*2);
  pos.setXYZ(i,x*scale,y*scale,z*scale);
 }
 geo.computeVertexNormals();
 return geo;
}

export function field(body,root,random){
 const outer=body.id==='kuiper',cloud=body.id==='oort';
 const side=body.id==='trojans-l4'?1:body.id==='trojans-l5'?-1:0;
 const palette=side?trojans:outer?ice:cloud?[0xe2ecfd,0xadbed8,0xc7e8ee]:stone;
 const rock=new T.Object3D(),tint=new T.Color();
 // Three static instance buffers. Animate only the three parent transforms.
 const bands=[];
 for(let j=0;j<3;j++){
  const mesh=new T.InstancedMesh(fragment(j),
   new T.MeshStandardMaterial({flatShading:true,roughness:1}),cloud?300:side?150:220);
  mesh.name=body.id+' sample '+(j+1);
  for(let i=0;i<mesh.count;i++){
   const a=TAU*random();
   if(cloud){
    // Uniform direction on the sphere for the hypothetical outer reservoir.
    const y=2*random()-1,w=Math.sqrt(1-y*y);
    rock.position.set(w*Math.cos(a),y,w*Math.sin(a)).multiplyScalar(.18+.26*(j+random()));
   }else if(side){
    // Mirror the two curved swarms. Thin the ends of each arc.
    const u=random()-random(),width=.20-.12*Math.abs(u);
    rock.position.set(.86*u,(random()-random())*width,side*(.55*u*u-.12)+(random()-random())*width);
   }else{
    // Thin separated rocky annuli versus a broader icy belt with an
    // inclined population. Spacing does not encode specific resonances.
    const r=outer?.52+.42*random():.41+.185*j+.14*random();
    rock.position.set(r*Math.cos(a),(random()-random())*(outer?.15:.075),r*Math.sin(a));
   }
   const s=.006+.028*random()**6;
   rock.scale.set(s,s*(.43+.55*random()),s*(.56+.5*random()));
   rock.rotation.set(a,TAU*random(),TAU*random());
   rock.updateMatrix();
   mesh.setMatrixAt(i,rock.matrix);
   mesh.setColorAt(i,tint.set(palette[Math.floor(random()*3)]).multiplyScalar(.55+.65*random()));
  }
  mesh.rotation.x=cloud?j*.84:outer?[.22,.47,.73][j]:.42;
  root.add(mesh);
  bands.push(mesh);
 }
 root.update=ms=>{
  for(let j=0;j<bands.length;j++){
   const period=(cloud?840000:outer?420000:160000)*(1+.38*j);
   const phase=(ms%period)/period*TAU;
   // Bounded sway keeps the Trojan swarms together instead of forming rings.
   bands[j].rotation.y=side?side*.13*Math.sin(phase):phase;
  }
 };
}
