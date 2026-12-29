const L=require('/home/user/geografie-kviz/.claude/worktrees/oblekani/look.js');const o={};const all=[].concat(...Object.values(L).filter(Array.isArray)).filter(x=>x&&x.id&&x.slot);
for(const i of all)o[i.id]={hat:!!i.hidesHat,hand:!!i.hidesHand,mono:!!i.keepsMonocle||(i.slot!=='face'),slot:i.slot,no:!!i.noColors};
console.log(JSON.stringify(o));
