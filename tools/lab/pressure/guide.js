// A coach follows the student's actual measurements. No task gates or scoring.
(() => {
  "use strict";
  const near=(a,b)=>Math.abs(a-b)<.001;
  const data={
    water:{
      purpose:"找出液體深度、密度與水壓的關係。",
      observe:"探頭深度、水壓讀值、圖線變化。",
      steps:[
        {text:"選清水，把探頭拖到 1 m。看看壓力計。",pose:"point",target:"water-depth",when:s=>s.liquid==="water"&&near(s.water,1)},
        {text:"清水 1 m 是 10 kPa。再把探頭移到 2 m。",pose:"wow",target:"water-depth",when:s=>s.liquid==="water"&&near(s.water,2)},
        {text:"維持 2 m，換成油。看水壓變成多少。",pose:"wow",target:"oil",when:s=>s.liquid==="oil"&&near(s.water,2)}
      ],
      done:"同樣 2 m，清水 20 kPa、油 16 kPa。也試試鹽水！"
    },
    gas:{
      purpose:"觀察密閉氣體體積與壓力的關係。",
      observe:"活塞位置、粒子間距、氣壓與乘積。",
      steps:[
        {text:"把活塞往右推，讓體積變成 0.75 L。",pose:"point",target:"gas-volume",when:s=>near(s.gas,.75)},
        {text:"再推到 0.50 L，看看壓力和粒子間距。",pose:"wow",target:"gas-volume",when:s=>near(s.gas,.5)},
        {text:"體積減半時壓力變兩倍。把活塞拉回 1 L。",pose:"wow",target:"gas-volume",when:s=>near(s.gas,1)}
      ],
      done:"壓力回到 101.3 kPa；再自由試不同體積。"
    },
    air:{
      purpose:"觀察外界大氣壓與水銀柱高度的關係。",
      observe:"水銀柱刻度、氣壓箭頭和柱高曲線。",
      steps:[
        {text:"將外界氣壓降到 80 kPa，看看水銀柱。",pose:"point",target:"air-pressure",when:s=>near(s.air,80)},
        {text:"80 kPa 時柱高約 60 cm。再升到 101.3 kPa。",pose:"wow",target:"air-pressure",when:s=>near(s.air,101.3)}
      ],
      done:"1 大氣壓時水銀柱約 76 cm。試試更低的氣壓！"
    }
  };
  const advance=(mode,phase,state)=>data[mode].steps[phase]?.when(state)?phase+1:phase;
  function prompt(mode,phase,state){
    const d=data[mode],step=d.steps[phase];
    let text=step?.text||d.done,target=step?.target||"";
    // If the student freely changed another variable, guide them to a fair comparison.
    if(mode==="water"&&phase<2&&state.liquid!=="water"){text="先切回清水，再移動探頭，比較同一種液體。";target="water-liquid";}
    if(mode==="water"&&phase===2&&!near(state.water,2)){text="先把探頭移回 2 m，再選油，比較相同深度。";target="water-depth";}
    return {purpose:d.purpose,observe:d.observe,text,target,pose:step?.pose||"thumb",total:d.steps.length,phase:Math.min(phase,d.steps.length)};
  }
  globalThis.PressureGuide=Object.freeze({advance,prompt});
})();
