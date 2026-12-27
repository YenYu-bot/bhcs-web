// 每個觀察任務挑一張關鍵證據讓學生讀圖／讀值；對照組先收齊，避免只點控制器就算完成。
const items = {
  'image:r': { requires: ['c'], question: '比對不移動的 F：玻片往右移後，視野中的像往哪裡移？',
    options: ['往右', '往左', '沒有移動'], correct: 1, feedback: '看看右邊目鏡視野和先前的正中央 F，再比較移動方向。' },
  'center:ok': { requires: [], question: '現在像回到中央了。剛才像偏左，要把玻片往哪裡移？',
    options: ['往左', '往右', '不必移動'], correct: 0, feedback: '回想像原本的位置，試著移動玻片並觀察右邊的視野。' },
  'focus:f': { requires: ['c'], question: '對照兩張對焦記錄：粗調節輪定位後，再轉細調節輪，清晰度如何改變？',
    options: ['100% 降到 80%', '完全沒有變化', '80% 提高到 100%'], correct: 2, feedback: '讀取目前的清晰度，再和粗調節輪找到影像時的讀值比較。' },
  'mag:o40': { requires: ['o4', 'o10'], question: '比較 4× 和 40× 物鏡：視野直徑與一排的細胞數如何改變？',
    options: ['直徑 4 → 0.4 mm、10 → 1 個', '直徑 0.4 → 4 mm、1 → 10 個', '直徑與細胞數都不變'], correct: 0, feedback: '看目前讀值和 4× 的紀錄，注意視野直徑與一排細胞數。' },
  'light:l401': { requires: ['l41', 'l43', 'l403'], question: '固定 40× 物鏡，從中光圈換成大光圈，視野的光線如何改變？',
    options: ['適中變太暗', '太暗變適中', '兩種都太亮'], correct: 1, feedback: '只比較兩張 40× 物鏡的紀錄；40× 中光圈和大光圈的光線狀態不同。' },
  'spec:elodea': { requires: ['onion'], question: '兩種植物標本都觀察了。哪一種看得到綠色的葉綠體？',
    options: ['兩種都有', '只有洋蔥鱗莖表皮', '只有水蘊草葉片'], correct: 2, feedback: '看兩種標本的視野：綠色小顆粒是葉綠體。' },
  'kind:stereo': { requires: ['compound'], question: '比較同一片 F 的兩種像：解剖顯微鏡與複式顯微鏡的成像方向有何差異？',
    options: ['解剖正立、複式上下左右相反', '兩種都正立', '解剖上下左右相反、複式正立'], correct: 0, feedback: '觀察左右兩張圖裡 F 的方向，而不是只看哪台顯微鏡的倍率大。' },
};
export const microscopeObservation = (step, sig) => items[step + ':' + sig] || null;
