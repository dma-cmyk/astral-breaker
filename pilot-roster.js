// The title, overdrive portrait and radio use the same stable save-file IDs.
export const pilots=[
  {id:'sora',name:'ソラ',call:'SORA',image:'./overdrive-pilot.webp',accent:'#ffce79'},
  {id:'lyra',name:'ライラ',call:'LYRA',image:'./pilot-lyra.webp',accent:'#72ffe7'},
  {id:'atlas',name:'アトラス',call:'ATLAS',image:'./pilot-atlas.webp',accent:'#ffa857'}
];
export const findPilot=id=>pilots.find(p=>p.id===id)||pilots[0];
