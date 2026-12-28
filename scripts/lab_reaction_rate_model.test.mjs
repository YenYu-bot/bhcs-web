// Model tests for tools/lab/reaction-rate/model.mjs (carried over from the removed marble desk suite; engine tests went with it).
import test from 'node:test';import assert from 'node:assert/strict';
import {BASELINE,MODEL_VERSION,VMAX_ML,CONSTANTS,PARTICLE_COUNTS,validateSettings,calculate,quantity,remainingMass,instantRate,radiusFraction,classify,changedFactors} from '../tools/lab/reaction-rate/model.mjs';
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
test('stoichiometry, excess acid, idealgas endpoint and100mL capacity independent arithmetic',()=>{assert.equal(MODEL_VERSION,'marble-acid-shrinking-1');assert.equal(.2/100,.002);near(.050*1-2*(.2/100),.046);near(VMAX_ML,.002*8.314*298.15/101.3*1000);near(VMAX_ML,48.94015992102665);assert.ok(VMAX_ML<100);assert.equal(CONSTANTS.syringeCapacityML,100);});
test('three radii and uncalibrated shrinking time anchors, same retreat speed',()=>{for(const[size,n]of Object.entries(PARTICLE_COUNTS)){const c=calculate({size});assert.equal(c.particleCount,n);assert.equal(c.time,{lump:180,granule:90,powder:18}[size]);near(4*Math.PI/3*(c.radiusMm/10)**3*n*2.7,.2);near(c.radiusMm/c.time,calculate(BASELINE).radiusMm/180);near(c.initialRate,3*VMAX_ML/c.time);assert.equal(c.product,VMAX_ML);}});
test('all5403 densepoints follow independent cubic conversion, massbalance and derivative',()=>{for(const[size,tau]of Object.entries({lump:180,granule:90,powder:18})){let previous=-1;for(let i=0;i<=1800;i++){const t=i*tau/1800,x=(1800-i)/1800,q=VMAX_ML*(1-x**3);near(quantity({size},t),q);near(remainingMass({size},t),.2*x**3);near(instantRate({size},t),3*VMAX_ML/tau*x*x);near(radiusFraction({size},t),x);near(quantity({size},t)/VMAX_ML+remainingMass({size},t)/.2,1);assert.ok(quantity({size},t)>=previous);previous=quantity({size},t);}assert.equal(quantity({size},tau+100),VMAX_ML);assert.equal(remainingMass({size},tau+100),0);assert.equal(instantRate({size},tau+100),0);}});
test('half radius means seveneighths gas not linearhalf; late slopes may cross',()=>{near(quantity(BASELINE,90),VMAX_ML*7/8);assert.ok(instantRate({size:'granule'},60)<instantRate(BASELINE,60));assert.ok(quantity({size:'granule'},60)>quantity(BASELINE,60));});
test('strict new settings reject old model and invalid time',()=>{for(const s of [{},{size:'other'},{size:'lump',cat:'none'},{size:'lump',amount:.2},null,[]])assert.throws(()=>validateSettings(s));for(const t of [-1,NaN,Infinity,'10'])for(const f of [quantity,remainingMass,instantRate,radiusFraction])assert.throws(()=>f(BASELINE,t));assert.deepEqual(changedFactors({size:'granule'}),['size']);assert.equal(classify(BASELINE).baseline,true);assert.equal(classify({size:'powder'}).eligible,true);});

import {MODES,factorData,OXYGEN_MAX_ML} from '../tools/lab/reaction-rate/factor-model.mjs';
test('original surface area values are unchanged across all model times',()=>{
 for(const z of MODES.size.keys)for(let t=0;t<=180;t++){
  const a=factorData('size',z,t),s={size:z};
  near(a.V,quantity(s,t));near(a.m,remainingMass(s,t));near(a.rate,instantRate(s,t));near(a.r,radiusFraction(s,t));
 }
});
test('concentration and temperature use independent conservative fixed-condition multipliers',()=>{
 const expected={concentration:{dilute:.5,standard:1,strong:1.5},temperature:{cold:.5,room:1,warm:2}};
 for(const [m,keys] of Object.entries(expected)){
  let previous=0;
  for(const [k,fac] of Object.entries(keys)){
   assert.ok(factorData(m,k,10).V>previous);previous=factorData(m,k,10).V;let prev=-1;
   for(let t=0;t<=180;t++){
    const a=factorData(m,k,t),x=Math.max(0,1-t*fac/90);
    near(a.V,VMAX_ML*(1-x**3));near(a.m,.2*x**3);near(a.rate,3*VMAX_ML/90*fac*x*x);near(a.end,90/fac);near(a.V/VMAX_ML+a.m/.2,1);assert.ok(a.V>=prev);prev=a.V;assert.equal(a.shape,'granule');assert.equal(a.gas,'CO₂');
   }
   assert.equal(factorData(m,k,180).V,VMAX_ML);
  }
 }
 // Even dilute HCl is in excess in the original reference amount of solution.
 assert.ok(.050*.5>2*.2/100);
});
test('catalyst affects rate but not theoretical oxygen endpoint; no fictitious finite completion',()=>{
 near(OXYGEN_MAX_ML,.002*8.314*298.15/101.3*1000);
 for(const [key,factor] of [['plain',1],['catalyzed',5]]){
  const k=Math.log(1000)/180*factor;let prev=-1;
  for(let t=0;t<=180;t++){
   const d=factorData('catalyst',key,t);near(d.V,OXYGEN_MAX_ML*(1-Math.exp(-k*t)));near(d.remaining,Math.exp(-k*t));near(d.V/OXYGEN_MAX_ML+d.remaining,1);near(d.rate,OXYGEN_MAX_ML*k*Math.exp(-k*t));assert.equal(d.gas,'O₂');assert.equal(d.catalyst,key==='catalyzed');assert.equal(d.complete,false);assert.equal(d.end,null);assert.ok(d.V>=prev);prev=d.V;
  }
 }
 assert.ok(factorData('catalyst','catalyzed',10).V>factorData('catalyst','plain',10).V);
 assert.ok(factorData('catalyst','plain',180).V<OXYGEN_MAX_ML);
 near(factorData('catalyst','plain',3600).V,OXYGEN_MAX_ML);
 near(factorData('catalyst','catalyzed',3600).V,OXYGEN_MAX_ML);
});
test('four factor mode settings reject crossed conditions or invalid time',()=>{
 for(const [m,k,t] of [['temperature','powder',0],['size','plain',0],['concentration','cold',0],['catalyst','warm',0],['other','lump',0],['size','lump',-1],['size','lump',NaN]])assert.throws(()=>factorData(m,k,t));
});
