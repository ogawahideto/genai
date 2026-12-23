/* 陣営の名前と色。金色（HERO_GOLD）は主人公の家専用なので、ここでは使わない */
const FACTIONS={
  oda:{n:'織田',c:'#e0702a'}, tokugawa:{n:'徳川（松平）',c:'#3fa7c9'}, imagawa:{n:'今川',c:'#9b4dca'},
  saito:{n:'斎藤',c:'#4d6fd1'}, oda_r:{n:'織田一族',c:'#c0703a'}, azai:{n:'浅井',c:'#2f4fa8'},
  asakura:{n:'朝倉',c:'#4f8a3a'}, takeda:{n:'武田',c:'#d23a32'}, honganji:{n:'本願寺・一向一揆',c:'#8a5a2c'},
  rokkaku:{n:'六角',c:'#6a8f99'}, miyoshi:{n:'三好',c:'#b0577a'}, ashikaga:{n:'足利将軍家',c:'#dcdcdc'},
  kitabatake:{n:'北畠',c:'#8a86a8'}, mori:{n:'毛利',c:'#2d8a6e'}, uesugi:{n:'上杉',c:'#4a4a4a'},
  rebel:{n:'離反勢',c:'#6b6b6b'}, akechi:{n:'明智',c:'#7b6cf0'}, iga:{n:'伊賀惣国一揆',c:'#7a6a4a'},
  neutral:{n:'',c:'#efe6d2'}
};
// 武将ごとの上書き：factions({takeda:{c:HERO_GOLD}, 新しい陣営:{n:'名',c:'#rrggbb'}})
const factions=(over={})=>{const o={};for(const k of new Set([...Object.keys(FACTIONS),...Object.keys(over)]))o[k]={...FACTIONS[k],...over[k]};return o;};
