// Original playable variants. Paint, pilot and equipment stay independent.
export const frames=Object.freeze([
  Object.freeze({id:'orpheus',code:'AX-17',name:'ORPHEUS',ja:'オルフェウス',role:'万能型',accent:'#79eaff',hp:100,move:1,cruise:1,boostCost:1,fire:1,power:1,salvos:0,reload:1,rocket:1,brief:'速度と装甲のバランス型。どの形態でも扱いやすい。'}),
  Object.freeze({id:'kestrel',code:'AX-09',name:'KESTREL',ja:'ケストレル',role:'軽量高速型',accent:'#a2ffc4',hp:84,move:1.25,cruise:1.18,boostCost:.77,fire:.78,power:.85,salvos:-4,reload:.88,rocket:.95,brief:'旋回と切り返しが速く、ブーストが長持ち。速射が得意だが装甲は薄い。'}),
  Object.freeze({id:'bastion',code:'AX-32',name:'BASTION',ja:'バスティオン',role:'重装砲撃型',accent:'#ffcf83',hp:128,move:.80,cruise:.88,boostCost:1.07,fire:1.29,power:1.50,salvos:6,reload:1.15,rocket:1.05,brief:'厚い装甲と大火力。通常の一斉射が6発増えるぶん、機体は重い。'})
]);
export const getFrame=id=>frames.find(f=>f.id===id)||frames[0];
