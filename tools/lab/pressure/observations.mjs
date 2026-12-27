import { ATM } from './model.mjs';

// The original eight evidence conditions are unchanged. The last measurement
// of each experiment requires the earlier comparisons and an observation.
export const pressureTargets = Object.freeze({
  air: Object.freeze([ATM, 80]),
  water: Object.freeze([0, 1, 2]),
  gas: Object.freeze([1, 0.75, 0.5]),
});
const observations = {
  'air:80': { requires: [ATM], question: '比較平地和高山的紀錄：外界氣壓變小時，水銀柱高度如何改變？',
    options: ['60.0 → 76.0 cm，變高', '76.0 → 60.0 cm，變低', '都是 76.0 cm，不變'], correct: 1,
    feedback: '看看平地的水銀柱高度，再讀高山的柱高。水銀種類不變，只改外界氣壓。' },
  'water:2': { requires: [0, 1], question: '同一槽水、外界氣壓不變。比較 0、1、2 m 的相對水壓，每深 1 m 有什麼規律？',
    options: ['每深 1 m 增加 10 kPa', '每深 1 m 減少 10 kPa', '相對水壓一直是 101.3 kPa'], correct: 0,
    feedback: '讀「水壓（相對）」欄，不是總壓力；比較 0 到 1 m 和 1 到 2 m 的差。' },
  'gas:0.5': { requires: [1, 0.75], question: '同一團密閉空氣、溫度不變：從 1.00 L 壓到 0.50 L，壓力和壓力 × 體積如何改變？',
    options: ['壓力減半，乘積不變', '壓力加倍，乘積也加倍', '壓力加倍，乘積不變'], correct: 2,
    feedback: '對照三個體積的紀錄，讀壓力及「壓力 × 體積」。體積減半時，乘積仍約 101.3 kPa·L。' },
};
export const pressureObservation = (step, value) => observations[step + ':' + value] || null;
