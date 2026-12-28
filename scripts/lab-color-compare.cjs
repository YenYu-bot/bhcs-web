'use strict';
const assert=require('node:assert/strict');

// Chromium rasterizes SVG filters on separate surfaces. A few pixels may
// differ by 1–6 channel levels even when CSS and the scene are identical.
// Compare decoded pixels (not PNG encoding) with a tightly bounded tolerance.
async function assertSamePalette(p,a,b,label,{allowTwoLevelDither=false}={}){
 if(a.equals(b))return;
 const diff=await p.evaluate(async ([first,second])=>{
  const unpack=async encoded=>{
   const img=new Image();
   img.src='data:image/png;base64,'+encoded;
   await img.decode();
   const canvas=document.createElement('canvas');
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
   return {width:canvas.width,height:canvas.height,data:ctx.getImageData(0,0,canvas.width,canvas.height).data};
  };
  const x=await unpack(first),y=await unpack(second);
  if(x.width!==y.width||x.height!==y.height)return {sizeMismatch:true};
  let max=0,sum=0,changed=0;
  for(let i=0;i<x.data.length;i+=4){
   let peak=0;
   for(let c=0;c<4;c++){const d=Math.abs(x.data[i+c]-y.data[i+c]);peak=Math.max(peak,d);sum+=d;}
   max=Math.max(max,peak);if(peak>2)changed++;
  }
  return {max,mean:sum/x.data.length,fraction:changed/(x.width*x.height)};
 },[a.toString('base64'),b.toString('base64')]);
 // Large areas of SVG gradients can dither by two levels after a compositor
 // repaint. Opt in only for a known gradient sample, and never allow a
 // single pixel outside that narrow bound under the dither exception.
 const boundedDither=allowTwoLevelDither&&diff.max<=2&&diff.fraction===0;
 const sparseRounding=diff.max<=8&&diff.mean<=.03&&diff.fraction<=.0025;
 assert.ok(!diff.sizeMismatch&&(boundedDither||sparseRounding),label+' '+JSON.stringify(diff));
 console.log('PASS bounded raster rounding '+label+' '+JSON.stringify(diff));
}
module.exports={assertSamePalette};
