import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const load=(p,replacements={})=>{let code=stripTypeScriptTypes(readFileSync(p,'utf8'));for(const [k,v] of Object.entries(replacements))code=code.replaceAll("'"+k+"'",JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');};
const design=load('src/roundDesign.ts'),engine=load('src/gameEngine.ts',{'./roundDesign':design});
const {RoomDurableObject}=await import(load('worker/index.ts',{'../src/gameEngine':engine,'../src/roundDesign':design}));
let count=0;
for(const phase of ['WAITING','MEMORIZE','ANSWERING','REVEALED','TEAM_REVEAL','TEAM_CONFIRMED'])for(const status of ['PLAYING','PAUSED']){
 const player={id:'p',teamId:'a',teamName:'A팀',members:['가족'],token:'p',joinedAt:0,connected:true,score:200};
 let state={code:'123456',title:'test',hostToken:'host',status,hostConnected:true,hostDisconnectedPause:true,startedAt:0,endsAt:Date.now()+10000,pausedRemaining:10000,participants:[player],teamNames:['A팀','B팀'],memberRoster:['가족'],gameId:'rice-thief',gamePhase:phase,roundIndex:2,gameAnswers:{a:0},scoredRounds:['rice-thief:0','rice-thief:1']};
 let alarm=state.endsAt;const msgs=[];const socket={readyState:1,send:m=>msgs.push(JSON.parse(m))};
 const room=new RoomDurableObject({storage:{get:async()=>structuredClone(state),put:async(k,v)=>{state=structuredClone(v)},deleteAlarm:async()=>{alarm=null},setAlarm:async t=>{alarm=t}}});room.sockets.add(socket);
 await room.handleMessage(socket,'host',{type:'GAME_END'});
 assert.equal(state.status,'LOBBY');assert.equal(state.gameId,null);assert.equal(state.gamePhase,'WAITING');assert.equal(state.roundIndex,0);assert.equal(state.endsAt,null);assert.equal(state.pausedRemaining,null);assert.equal(state.hostDisconnectedPause,false);assert.deepEqual(state.gameAnswers,{});assert.equal(alarm,null);assert.deepEqual(state.participants,[player]);assert.deepEqual(state.scoredRounds,['rice-thief:0','rice-thief:1']);assert.equal(msgs.at(-1).room.gameId,null);
 await room.handleMessage(socket,'host',{type:'SELECT_GAME',gameId:'clock'});assert.equal(state.gameId,'clock');await room.handleMessage(socket,'host',{type:'GAME_START'});assert.equal(state.gamePhase,'MEMORIZE');assert.equal(state.status,'PLAYING');assert.ok(alarm>Date.now());assert.equal(state.participants[0].score,200);count++;
}
console.log('Mini-game end, preserved room and next-game start verified in '+count+' server scenarios.');
