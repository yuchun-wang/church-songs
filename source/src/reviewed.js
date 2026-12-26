// Chords that sit between two characters were looked at one by one on 2026-12-26. Those where the nearest
// character also fits the words are settled; the ones listed here still need someone who can sing them.
// file name -> "line:chord", as in the song's unsure list
const ASK={
'你是祝福的管道':'5:4 8:4','全能上帝是我的主我的神':'7:4','唯有主愛充滿在我心':'9:1','耶穌祢是我起初的真愛':'8:6','使命':'8:0','復興':'4:5','神的恩惠':'4:4','來到寶座前':'9:0','神的寶座在這裡':'10:2','同心站立':'9:1','微小的聲音':'4:2 5:2 5:3','瞳人':'4:4','祢是良善':'3:5','我們獻上':'3:4 4:4 6:4 7:4','Get Ready for the Best':'3:7','是祢是祢':'7:2','耶穌我醫治者':'8:3','若沒有祢':'10:3','我們敬拜祢':'13:0','我的拯救者':'11:0','我的牧人la':'12:0','溫柔聖靈':'7:1 9:0','Shekinah榮耀':'3:2 10:1','在呼召我之處':'7:2','出口':'6:5 10:3','在世界的另一端':'3:4','家':'3:1','打開眾城門':'6:6','飛翔':'3:4','主你永遠與我同在':'9:6','為著你的榮耀':'14:3','Not Afraid':'9:3 11:2','使我更像祢':'4:2 7:2','相信應許':'7:5','給祢我全所有':'5:4','轉眼仰望':'3:3','Holy and Anointed One':'4:8 8:1 8:2 11:0 12:0 13:0','The Perfect Love of Jesus':'4:5 7:3 10:0 11:1 15:2','將天敞開':'7:3 9:4 10:4','一路不孤單':'10:0','吹起復興的風':'8:1 9:2','唯一的使命':'4:2 6:2 8:1 10:1','雨過會天晴 (耶穌耶穌我呼求祢)':'5:1'};
export const ask=(name,unsure)=>{const a=(ASK[name.trim()]||'').split(' ');return unsure.filter(u=>a.includes(u))};
export const total=Object.values(ASK).join(' ').split(' ').length;
