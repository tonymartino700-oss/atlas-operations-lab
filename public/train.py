"""Python 3, no packages. Run python3 train.py train_FD001.txt
Source https://github.com/DemetraAS/C-MAPSS/blob/main/train_FD001.txt
NASA C-MAPSS simulated turbofans. Offline benchmark, no facility inference.
"""
import sys, math
from statistics import mean
rows=[list(map(float,l.split())) for l in open(sys.argv[1]) if l.strip()]
assert len(rows)==20631 and all(len(r)==26 and all(map(math.isfinite,r)) for r in rows)
end={r[0]:r[1] for r in rows}
assert set(end)==set(range(1,101))
def y(r):return int(end[r[0]]-r[1]<30)
train=[r for r in rows if r[0]<=80]
test=[r for r in rows if r[0]>80]
model=[]
for j in [6,7,8,11,15,16,19,21,24,25]:
 m=mean(r[j] for r in train)
 v=mean((r[j]-m)**2 for r in train)
 a,b=[mean(r[j] for r in train if y(r)==k) for k in [0,1]]
 model.append((j,(a+b)/2,(b-a)/v))
print(model)
for h in [-5,0,5,10,15]:
 cm=[0]*4
 for r in test:
  score=sum((r[j]-m)*w for j,m,w in model)
  cm[2*y(r)+int(score>h)]+=1
 print(h,'TN FP FN TP',cm)
 if h==0:assert cm==[3513,380,27,573]
