const words = [
 ['salmon','лосось'],['trout','форель'],['herring','сельдь'],['mackerel','скумбрия'],['cod','треска'],['pike','щука'],
 ['shrimp','креветка',['shrimps']],['squid','кальмар'],['octopus','осьминог'],['crab','краб'],['lobster','омар'],['oysters','устрицы',['oyster']],['caviar','икра'],['poached salmon','припущенный лосось'],['smoked salmon','копчёный лосось']
].map(([name,ru,aliases=[]],id)=>({id,name,ru,aliases,img:'assets/images/food-'+id+'.webp'}));
const missions=['Know Your Seafood','Catering Check','Business Class Service','Cabin Conversation'];
const fieldNotes=[
 'Look for a silvery body with scattered dark spots high on its sides.',
 'Look for the pink band and dark spots along its sides.',
 'Look for a slim, bright silver body with an unstriped back.',
 'Look for dark, wavy stripes across its back.',
 'Look for three separate dorsal fins and a small barbel under the chin.',
 'Look for a long, spotted body and a broad, pointed snout.',
 'Look for a curved, segmented body and long antennae.',
 'Look for an elongated mantle with fins above the arms.',
 'Look for a rounded mantle and eight arms with suckers.',
 'Look for a wide shell and a short body between two claws.',
 'Look for large claws and a long, segmented tail.',
 'Look for rough, irregular shells with a smooth inner surface.',
 'Look for a cluster of small, glossy beads.',
 'Look for one thick, opaque fillet that flakes apart.',
 'Look for thin, folded, translucent slices.'
];
const briefs=['Identify all 15 items in the galley before departure.','Listen to the delivery and count the portions on board.','Listen to each passenger and prepare their tray.','Take the passenger seat. Order your first choice, ask about alternatives and choose a cold dish.'];
const people=[
 {seat:'1A',items:[14],line:'Could I have the smoked salmon, please?'},
 {seat:'1K',items:[10,12],line:'I’d like the lobster and caviar, please.'},
 {seat:'2A',items:[7],line:'Could I have the squid, please?'},
 {seat:'2K',items:[13],line:'I’ll have the poached salmon, please.'},
 {seat:'3A',items:[11],line:'Do you have oysters?'},
 {seat:'3K',items:[1],line:'I’d like the trout, please.'},
 {seat:'1A',items:[1],alt:4,line:'Could I have the trout, please?',again:'I’ll have the cod, thank you.'},
 {seat:'1K',items:[10],alt:6,line:'Could I have the lobster, please?',again:'I’ll try the shrimp, thank you.'}
];
const deliveries=[[[0,2],[4,1]],[[6,3],[10,2]],[[7,2],[8,1],[9,3]],[[2,1],[3,2],[5,1]],[[13,2],[14,3],[12,1]]];
const plates=[14,10,12,7,13,11,1,4,6];
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const ids=words.map(w=>w.id);
function choices(required,pool,n){
 const extras=shuffle(pool.filter(id=>!required.includes(id)));
 return shuffle([...required,...extras.slice(0,n-required.length)]);
}
function recognition(id){
 const pair=[[0,1],[2,3],[4,5],[7,8],[9,10],[13,14]].find(p=>p.includes(id));
 return choices(pair||[id],ids,4);
}
function fresh(){
 const orders=[...deliveries,...extraOrders.map(group=>shuffle(group)[0])];
 return {version:2,m:0,i:0,season:[shuffle(ids),orders,people.map((_,i)=>i),dialogue.map((_,i)=>i)],score:0,correct:0,mistakes:[],first:{},listened:0,heardRight:0,orders:0,elapsed:0,miss:false,hints:0,basket:{},phase:0,done:false,history:[],text:false,screen:'home',review:null};
}
const normalized=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
function matches(id,s){return [words[id].name,...words[id].aliases].includes(normalized(s))}
function orderLine(pairs){const parts=pairs.map(([id,n])=>['','one','two','three'][n]+' portion'+(n===1?'':'s')+' of '+words[id].name);return 'We have '+parts.slice(0,-1).join(', ')+' and '+parts.at(-1)+'.'}

const extraOrders=[
 [[[4,2],[10,1],[14,3]],[[1,1],[9,2],[2,1]],[[7,3],[5,2],[6,1]]],
 [[[12,1],[3,2],[13,1],[11,3]],[[4,3],[0,1],[6,2],[8,1]],[[5,1],[9,3],[14,2],[2,2]]]
];
const allOrders=[...deliveries,...extraOrders.flat()];
const dialogue=[
 {crew:'Good evening. What would you like today?',replies:['Could I have the crab, please?', 'Could I have the cod, please?', 'Just the shrimp for me, please.'],tip:'Your first choice is crab.',word:9},
 {crew:'I’m sorry, we’ve run out of crab.',replies:['Which fish dishes do you still have?', 'Could you bring me the crab now?', 'No more for me, thank you.'],tip:'Ask what fish is available.',word:9},
 {crew:'We have poached salmon and smoked salmon.',replies:['Which one is served cold?', 'Could I have both, please?', 'Is there any crab left?'],tip:'Find out which dish is served cold.',word:14},
 {crew:'The smoked salmon is served cold. The poached salmon is warm.',replies:['I’ll have the smoked salmon, please.', 'The poached salmon for me, please.', 'I’ll wait for the crab, thank you.'],tip:'Order the cold dish.',word:14}
];
const farewell='Certainly. Here is your smoked salmon. Enjoy your meal.';
