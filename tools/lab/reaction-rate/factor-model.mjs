// Teaching-only extensions. Original surface contact model stays unchanged.
// The temperature and concentration multipliers are illustrative assumptions,
// not measured HCl rate laws. All reported gas volumes use common reference T/P.
import {calculate,quantity,remainingMass,radiusFraction,instantRate,VMAX_ML,CONSTANTS,PARTICLE_COUNTS} from './model.mjs';
export const MODES=Object.freeze({
 size:Object.freeze({title:'接觸面積',keys:Object.freeze(['lump','granule','powder']),left:'lump',right:'powder'}),
 concentration:Object.freeze({title:'濃度',keys:Object.freeze(['dilute','standard','strong']),left:'dilute',right:'strong'}),
 temperature:Object.freeze({title:'溫度',keys:Object.freeze(['cold','room','warm']),left:'cold',right:'warm'}),
 catalyst:Object.freeze({title:'催化劑',keys:Object.freeze(['plain','catalyzed']),left:'plain',right:'catalyzed'})
});
const OPTIONS=Object.freeze({
 lump:{label:'塊狀',shape:'lump',factor:1},granule:{label:'顆粒',shape:'granule',factor:1},powder:{label:'粉末',shape:'powder',factor:1},
 dilute:{label:'0.5 M',shape:'granule',concentration:.5,factor:.5},standard:{label:'1.0 M',shape:'granule',concentration:1,factor:1},strong:{label:'1.5 M',shape:'granule',concentration:1.5,factor:1.5},
 cold:{label:'15°C',shape:'granule',temperature:15,factor:.5},room:{label:'25°C',shape:'granule',temperature:25,factor:1},warm:{label:'35°C',shape:'granule',temperature:35,factor:2},
 plain:{label:'未加催化劑',k:Math.log(1000)/180,catalyst:false},catalyzed:{label:'加入 MnO₂',k:5*Math.log(1000)/180,catalyst:true}
});
export const option=key=>Object.hasOwn(OPTIONS,key)?OPTIONS[key]:null;
export const OXYGEN_MAX_ML=.002*CONSTANTS.gasConstant*CONSTANTS.temperatureK/CONSTANTS.pressureKPa*1000;
export function factorData(mode,key,t){
 if(!Object.hasOwn(MODES,mode)||!MODES[mode].keys.includes(key)||!Number.isFinite(t)||t<0)throw new TypeError('無效的反應速率條件或時間');
 const o=OPTIONS[key];
 if(mode==='catalyst'){
  const remaining=Math.exp(-o.k*t);
  return {gas:'O₂',V:OXYGEN_MAX_ML*-Math.expm1(-o.k*t),max:OXYGEN_MAX_ML,m:remaining*100,r:remaining,rate:OXYGEN_MAX_ML*o.k*remaining,initialRate:OXYGEN_MAX_ML*o.k,end:null,remaining,complete:false,catalyst:o.catalyst};
 }
 const s={size:o.shape},effective=t*o.factor,model=calculate(s),r=radiusFraction(s,effective);
 return {gas:'CO₂',V:quantity(s,effective),max:VMAX_ML,m:remainingMass(s,effective),r,rate:instantRate(s,effective)*o.factor,initialRate:model.initialRate*o.factor,end:model.time/o.factor,remaining:r**3,complete:r===0,shape:o.shape,particleCount:PARTICLE_COUNTS[o.shape]};
}
