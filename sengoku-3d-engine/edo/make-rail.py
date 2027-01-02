# 路線図の線と駅を作る： python edo/make-rail.py <rail.json のあるフォルダ>
# rail.json は、地理院地図Vector（提供実験）の線路 railway を路線番号 rtCode ごとにまとめ、駅名 label を足したもの
import json,sys,math,heapq,os
D=json.load(open(os.path.join(sys.argv[1],'rail.json'),encoding='utf8'));L,S=D['L'],D['S']
B=(-90.4,135.6,-99.9,122.0)
# 名前、色、路線番号、通る駅（地図の範囲の中。順に線路をたどる）
T=[
('銀座線','#ff9500',['40203800004'],'渋谷 表参道 外苑前 青山一丁目 赤坂見附 溜池山王 虎ノ門 新橋 銀座 京橋 日本橋 三越前 神田 末広町 上野広小路 上野 稲荷町 田原町 浅草'),
('丸ノ内線','#f62e36',['40203800005'],'東高円寺 新中野 中野坂上 西新宿 新宿 新宿三丁目 新宿御苑前 四谷三丁目 四ツ谷 赤坂見附 国会議事堂前 霞ケ関 銀座 東京 大手町 淡路町 御茶ノ水 本郷三丁目 後楽園 茗荷谷 新大塚 池袋'),
('日比谷線','#b5b5ac',['40203800002'],'中目黒 恵比寿 広尾 六本木 神谷町 虎ノ門ヒルズ 霞ケ関 日比谷 銀座 東銀座 築地 八丁堀 茅場町 人形町 小伝馬町 秋葉原 仲御徒町 上野 入谷 三ノ輪 南千住 北千住'),
('東西線','#009bbf',['40203800006'],'中野 落合 高田馬場 早稲田 神楽坂 飯田橋 九段下 竹橋 大手町 日本橋 茅場町 門前仲町 木場 東陽町 南砂町 西葛西 葛西 浦安 南行徳 行徳 妙典'),
('千代田線','#00bb85',['40203800003'],'代々木上原 代々木公園 明治神宮前 表参道 乃木坂 赤坂 国会議事堂前 霞ケ関 日比谷 二重橋前 大手町 新御茶ノ水 湯島 根津 千駄木 西日暮里 町屋 北千住 綾瀬 北綾瀬'),
('有楽町線','#c1a470',['40203800007'],'小竹向原 千川 要町 池袋 東池袋 護国寺 江戸川橋 飯田橋 市ヶ谷 麹町 永田町 桜田門 有楽町 銀座一丁目 新富町 月島 豊洲 辰巳 新木場'),
('半蔵門線','#8f76d6',['40203800009'],'渋谷 表参道 青山一丁目 永田町 半蔵門 九段下 神保町 大手町 三越前 水天宮前 清澄白河 住吉 錦糸町 押上'),
('南北線','#00ac9b',['40203800008'],'赤羽岩淵 志茂 王子神谷 王子 西ヶ原 駒込 本駒込 東大前 後楽園 飯田橋 市ヶ谷 四ツ谷 永田町 溜池山王 六本木一丁目 麻布十番 白金高輪 白金台 目黒'),
('副都心線','#9c5e31',['40203800020'],'小竹向原 千川 要町 池袋 雑司が谷 西早稲田 東新宿 新宿三丁目 北参道 明治神宮前 渋谷'),
('浅草線','#ec6e65',['40203800010'],'中延 戸越 五反田 高輪台 泉岳寺 三田 大門 新橋 東銀座 宝町 日本橋 人形町 東日本橋 浅草橋 蔵前 浅草 本所吾妻橋 押上'),
('三田線','#0079c2',['40203800011'],'西台 蓮根 志村三丁目 志村坂上 本蓮沼 板橋本町 板橋区役所前 新板橋 西巣鴨 巣鴨 千石 白山 春日 水道橋 神保町 大手町 日比谷 内幸町 御成門 芝公園 三田 白金高輪 白金台 目黒'),
('新宿線','#6cbb5a',['40203800012'],'新宿 新宿三丁目 曙橋 市ヶ谷 九段下 神保町 小川町 岩本町 馬喰横山 浜町 森下 菊川 住吉 西大島 大島 東大島 船堀 一之江 瑞江 篠崎'),
('大江戸線','#b6007a',['40203800013'],'落合南長崎 中井 東中野 中野坂上 西新宿五丁目 都庁前 新宿 代々木 国立競技場 青山一丁目 六本木 麻布十番 赤羽橋 大門 汐留 築地市場 勝どき 月島 門前仲町 清澄白河 森下 両国 蔵前 新御徒町 上野御徒町 本郷三丁目 春日 飯田橋 牛込神楽坂 牛込柳町 若松河田 東新宿 新宿西口 都庁前'),
('山手線','#9acd32',['40201000187','40201000126','40201000131','40201888888'],'東京 有楽町 新橋 浜松町 田町 高輪ゲートウェイ 品川 大崎 五反田 目黒 恵比寿 渋谷 原宿 代々木 新宿 新大久保 高田馬場 目白 池袋 大塚 巣鴨 駒込 田端 西日暮里 日暮里 鶯谷 上野 御徒町 秋葉原 神田 東京'),
('京浜東北線','#00b2e5',['40201000126','40201888888','40201000131'],'赤羽 東十条 王子 上中里 田端 西日暮里 日暮里 鶯谷 上野 御徒町 秋葉原 神田 東京 有楽町 新橋 浜松町 田町 高輪ゲートウェイ 品川 大井町'),
('中央線','#f15a22',['40201000121'],'中野 東中野 大久保 新宿 代々木 千駄ヶ谷 信濃町 四ツ谷 市ヶ谷 飯田橋 水道橋 御茶ノ水 神田 東京'),
('総武線','#ffd400',['40201000104','40201000121'],'御茶ノ水 秋葉原 浅草橋 両国 錦糸町 亀戸 平井 新小岩 小岩 市川'),
('京葉線','#c9242f',['40201000065'],'東京 八丁堀 越中島 潮見 新木場 葛西臨海公園 舞浜 新浦安'),
('ゆりかもめ','#27408b',['40202000208'],'新橋 汐留 竹芝 日の出 芝浦ふ頭 お台場海浜公園 台場 東京国際クルーズターミナル テレコムセンター 青海 東京ビッグサイト 有明 有明テニスの森 市場前 新豊洲 豊洲'),
('りんかい線','#00418e',['40202000338'],'大崎 大井町 品川シーサイド 天王洲アイル 東京テレポート 国際展示場 東雲 新木場')]
def graph(cs):
    N=[];A=[];G={};K=.5
    def near(p,r):
        i,j=math.floor(p[0]/K),math.floor(p[1]/K);m=math.ceil(r/K)
        return [(math.dist(p,N[q]),q) for a in range(i-m,i+m+1) for b in range(j-m,j+m+1) for q in G.get((a,b),()) if math.dist(p,N[q])<r]
    E=[]
    for c in cs:
        for P,_,_ in L.get(c,[]):
            pv=None
            for a,b in zip(P,P[1:]):
                n=max(1,math.ceil(math.dist(a,b)/.3))
                for k in range(0 if pv is None else 1,n+1):
                    p=(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);q=len(N);N.append(p);A.append([]);G.setdefault((math.floor(p[0]/K),math.floor(p[1]/K)),[]).append(q)
                    if pv is None:E.append(q)
                    else:d=math.dist(N[pv],p);A[pv].append((q,d));A[q].append((pv,d))
                    pv=q
            if pv is not None:E.append(pv)
    for e in E:
        for d,q in near(N[e],1.3):
            if q!=e:A[e].append((q,d*2+.02));A[q].append((e,d*2+.02))
    return N,A,near
def route(N,A,s,t):
    D={s:0};P={};H=[(0,s)]
    while H:
        d,u=heapq.heappop(H)
        if u==t:
            o=[u]
            while u in P:u=P[u];o.append(u)
            return d,o[::-1]
        if d>D[u]:continue
        for v,w in A[u]:
            if d+w<D.get(v,1e9):D[v]=d+w;P[v]=u;heapq.heappush(H,(d+w,v))
    return None,None
def rdp(P,e):
    if len(P)<3:return P
    a,b=P[0],P[-1];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;m=k=0
    for i,p in enumerate(P[1:-1],1):
        d=abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)/l if l>1e-3 else math.dist(p,a)
        if d>m:m,k=d,i
    return [a,b] if m<e else rdp(P[:k+1],e)[:-1]+rdp(P[k:],e)
out=[];ST={};bad=0
for nm,col,cs,st in T:
    N,A,near=graph(cs);st=st.split();V=[]
    for s in st:
        if s not in S:print('  駅名なし',nm,s);bad+=1;continue
        c=near(S[s],4)
        if not c:print('  線路が遠い',nm,s);bad+=1;continue
        V.append((s,min(c)[1]))
        if min(c)[0]>1.5:print('  離れ %.1f'%min(c)[0],nm,s)
    R=[]
    for (a,i),(b,j) in zip(V,V[1:]):
        d,p=route(N,A,i,j);e=math.dist(N[i],N[j])
        if p is None or d>e*1.9+3:print('  つながらない' if p is None else '  遠回り %.1f/%.1f'%(d,e),nm,a,b);bad+=1;p=[i,j] if p is None else p
        R+=[N[q] for q in p][1 if R else 0:]
    inb=lambda p:B[0]<p[0]<B[1] and B[2]<p[1]<B[3]
    R=[p for p in R if inb(p)];Q=rdp(R[:len(R)//2+1],.06)[:-1]+rdp(R[len(R)//2:],.06)
    for s,i in V:
        if inb(N[i]):ST.setdefault(s,[]).append(N[i])
    out.append([nm,col,[round(v*100) for p in Q for v in (p[0],-p[1])]]);print(nm,len(Q),'点',len(V),'駅')
# 同じ駅は、線路ごとの位置の平均に置く
SS=[[s,round(sum(p[0] for p in P)/len(P)*100),round(-sum(p[1] for p in P)/len(P)*100),len(P)] for s,P in ST.items()]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rail.js'),'w',encoding='utf8',newline='\n').write('/* 今の路線図。make-rail.py が地理院地図Vectorから作る。直接直さない */\nconst RAIL='+json.dumps({'L':out,'S':SS},ensure_ascii=False,separators=(',',':'))+';\n')
print('駅',len(SS),'問題',bad)
