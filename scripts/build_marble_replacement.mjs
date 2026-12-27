// The directory keeps a derived copy of the researcher runtime with updated mission text
// and complete icon + mission mappings for all 52 tools/science/ directory cards.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const EXTRA_STATIONS = {
  'mini-lab': ['', '從安全守則、器材認識到水質與酸鹼生活實驗，適合國小親子或師生共學。'],
  'frog-dissection': ['circulation', '依步驟觀察青蛙外部與內部器官構造，完成虛擬解剖與構造辨識。'],
  'circuit-guided': ['circuit', '親手接線、操作開關與安培計／伏特計，實測串並聯的電流與電壓分佈。'],
  'buoyancy': ['buoyancy', '把鋁塊放進清水與濃鹽水，量出浮力與排開液重，找出浮沉規律。'],
  'lever': ['lever-torque', '移動並加掛砝碼，比較左右兩邊力矩，找出槓桿平衡的條件。'],
  'pulley': ['pulley-incline', '比較定滑輪、動滑輪與滑輪組的拉力、拉繩距離與做的功。'],
  'incline': ['pulley-incline', '沿不同長度與高度的斜面拉木箱，比較省力程度、功與摩擦影響。'],
  'friction-efficiency': ['spring-friction', '在光滑、粗糙與砂紙坡面比較拉力做的功、位能與摩擦生熱，算出機械效率。'],
  'motion': ['motion-graphs', '操作小車並比對位置–時間圖與速度–時間圖，練習讀圖與累積觀察證據。'],
  'mirror': ['reflection-refraction', '比較平面鏡、凸面鏡與凹面鏡五種物距的成像性質與光屏實像。'],
  'lens': ['optics', '移動物體與光屏，比較凸透鏡與凹透鏡的實像、虛像與放大倍率。'],
  'pressure': ['pressure', '操作托里切利氣壓計、水下壓力探頭與密閉針筒，比較表壓、絕對壓力與氣體壓縮。'],
  'moon': ['moon', '讓月球繞地球公轉，對照月相變化並找出日食與月食的交點條件。'],
  'atom': ['atom-builder', '調整質子、中子與電子數量，分辨元素、離子電荷與同位素。'],
  'weather': ['weather-systems', '比較高低氣壓、南北半球風向與冷鋒、暖鋒、滯留鋒的天氣變化。'],
  'metal': ['metal-activity', '把鋅、鐵、銅放進鹽類溶液與稀鹽酸，用析出與氣泡證據排出金屬活性。'],
  'electrolysis': ['cell-electrolysis', '比較鋅銅電池電子流向、電解水產生氫氧氣體與電解硫酸銅電鍍。'],
  'heat': ['specific-heat', '用相同熱源加熱水與鐵，比較升溫曲線與質量變化，分清熱量、溫升與比熱。'],
  'circuit': ['circuit', '接通開關快速比較電池數、串聯與並聯的電流、電壓與燈泡亮度。'],
  'phase': ['heat', '持續加熱冰塊，追蹤熔化與沸騰的溫度平台並比較質量加倍的差異。'],
  'balance': ['particle', '調整反應式係數，清點反應前後各種原子個數，完成化學反應式平衡。'],
  'indicator': ['acid-base', '滴加石蕊、酚酞與廣用指示劑，用顏色變化判斷五種溶液的酸鹼強弱。'],
  'newton': ['force', '改變拉力、質量與摩擦力，從小車每秒位置找出合力、質量與加速度關係。'],
  'color': ['optics', '疊合紅綠藍三原色光與青洋紅黃顏料，比較相加與相減混色及物體顏色。'],
  'eye': ['optics', '觀察正常眼、近視與遠視的成像位置，挑選合適透鏡把像調回視網膜。'],
  'microscope': ['microscope', '移動玻片、粗細對焦、切換倍率與光圈，比較洋蔥、水蘊草與解剖顯微鏡。'],
  'photosynthesis': ['photosynthesis', '只改光照、二氧化碳或水溫其中一項，數氧氣泡找出光合作用限制因素。'],
  'genetics': ['genetics', '用棋盤方格排出豌豆基因型、做試交，並比較理論機率與實際隨機抽樣。'],
  'earthquake': ['plate', '比較三種板塊邊界的震源深度，再用 P 波與 S 波時間差與三測站找震央。'],
  'wave': ['wave', '觀察繩波質點振動、固定端與自由端反射、脈波疊加，並數駐波節點算波長。'],
  'motor': ['electromagnet', '觀察通電線圈在磁場中的受力，比較電流方向、磁場與換向器如何讓馬達持續轉動。'],
};

export function buildMarbleDirectory(root) {
  const source = fs.readFileSync(path.join(root, 'assets/researcher-lab.js'), 'utf8');
  const before = '一次只改濃度、溫度、顆粒大小或催化劑，比較反應快慢和最後的產物量。';
  const after = '固定大理石總質量與過量稀鹽酸，只改粒徑，觀察氣泡並用二氧化碳體積曲線比較速率與總量。';
  if (source.split(before).length !== 2) throw Error('Reaction directory mission source must match exactly once');
  const stationAnchor = "'moon-phases':['moon']};";
  if (source.split(stationAnchor).length !== 2) throw Error('Directory STATION map anchor must match exactly once');
  const extraSerialized = Object.entries(EXTRA_STATIONS)
    .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
    .join(',');
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const sourceHash = sha(source);
  const patched = source
    .replace(before, after)
    .replace(stationAnchor, `'moon-phases':['moon'],${extraSerialized}};`);
  const derived = '// Generated directory-only copy from researcher-lab.js SHA256 ' + sourceHash + '\n' + patched;
  fs.writeFileSync(path.join(root, 'assets/researcher-marble-directory.js'), derived);
  const page = path.join(root, 'tools/science/index.html');
  const html = fs.readFileSync(page, 'utf8');
  const from = '../../assets/researcher-lab.js?v=' + sourceHash.slice(0, 12);
  if (html.split(from).length !== 2) throw Error('Directory original script reference must be unique');
  fs.writeFileSync(page, html.replace(from, '../../assets/researcher-marble-directory.js?v=' + sha(derived).slice(0, 12)));
}
