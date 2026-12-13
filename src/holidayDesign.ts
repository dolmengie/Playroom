// Actual licensed holiday recordings. File keys are new to avoid old cached audio.
export const TRACKS={
 "holidayLobby": {
  "title": "We Wish you a Merry Christmas",
  "file": "We Wish You",
  "isrc": "USUAN1100369"
 },
 "holidayShow": {
  "title": "Deck the Halls B",
  "isrc": "USUAN1100368"
 },
 "holidayComic": {
  "title": "Up on a Housetop",
  "isrc": "USUAN1100365"
 },
 "holidaySneak": {
  "title": "Dance of the Sugar Plum Fairy",
  "isrc": "USUAN1100625"
 },
 "holidayRush": {
  "title": "Jingle Bells",
  "isrc": "USUAN1100187"
 },
 "holidayCalm": {
  "title": "Deck the Halls A",
  "isrc": "USUAN1100263"
 },
 "holidayDance": {
  "title": "Dance of the Tuba Plum Fairy",
  "isrc": "USUAN1900027"
 },
 "holidayTree": {"title":"Oh, Christmas Tree","isrc":"USUAN1100366"},
 "holidayRap": {"title":"Christmas Rap","isrc":"USUAN1500080"},
 "holidayDrama": {
  "title": "Sugar Plum Breakdown",
  "isrc": "USUAN1100624"
 }
} as const;
export type HolidayTrack=keyof typeof TRACKS;
export function holidayFile(key:HolidayTrack){const t=TRACKS[key];return 'file' in t?t.file:t.title;}
export const HOLIDAY_PROFILES={
 "rice-thief": {
  "track": "holidayComic",
  "style": "santa",
  "color": "#ae3942",
  "trim": "#fff4df"
 },
 "spot-difference": {
  "track": "holidayTree",
  "style": "scarf",
  "color": "#205e50",
  "trim": "#eac56b"
 },
 "missing-card": {
  "track": "holidayTree",
  "style": "vest",
  "color": "#7b3349",
  "trim": "#f2d19b"
 },
 "night-visitor": {
  "track": "holidayComic",
  "style": "detective",
  "color": "#344e50",
  "trim": "#d8b36a"
 },
 "balloon-pop": {
  "track": "holidayRush",
  "style": "elf",
  "color": "#33845c",
  "trim": "#f2e5d5"
 },
 "count-fish": {
  "track": "holidayRush",
  "style": "knit",
  "color": "#3f8297",
  "trim": "#f2d1a4"
 },
 "ringtone": {
  "track": "holidayCalm",
  "style": "ribbon",
  "color": "#772e56",
  "trim": "#f5dda4"
 },
 "number-combo": {
  "track": "holidayTree",
  "style": "knit",
  "color": "#365479",
  "trim": "#a9d7dc"
 },
 "clock": {
  "track": "holidayTree",
  "style": "vest",
  "color": "#776040",
  "trim": "#f4e6bc"
 },
 "watermelon-seeds": {
  "track": "holidayComic",
  "style": "elf",
  "color": "#407953",
  "trim": "#dc9395"
 },
 "target": {
  "track": "holidayRush",
  "style": "scarf",
  "color": "#9a3c36",
  "trim": "#f6d18a"
 },
 "xylophone": {
  "track": "holidayCalm",
  "style": "ribbon",
  "color": "#695485",
  "trim": "#f4d98a"
 },
 "fart-count": {
  "track": "holidayComic",
  "style": "santa",
  "color": "#86534c",
  "trim": "#f7e0cb"
 },
 "can-can": {
  "track": "holidayDance",
  "style": "ribbon",
  "color": "#9c375b",
  "trim": "#ffe4a0"
 },
 "sprint": {
  "track": "holidayRush",
  "style": "sport",
  "color": "#a93238",
  "trim": "#f7e1ac"
 },
 "stepping-stones": {
  "track": "holidayRush",
  "style": "elf",
  "color": "#2c6e61",
  "trim": "#c8eadf"
 },
 "dance-dance": {
  "track": "holidayShow",
  "style": "sparkle",
  "color": "#5b3982",
  "trim": "#ffe08c"
 },
 "shapes": {
  "track": "holidayTree",
  "style": "knit",
  "color": "#3d7280",
  "trim": "#f4daa7"
 },
 "picture-puzzle": {
  "track": "holidayShow",
  "style": "vest",
  "color": "#785d91",
  "trim": "#e4d5aa"
 },
 "who-is-it": {
  "track": "holidayComic",
  "style": "detective",
  "color": "#6d3549",
  "trim": "#dfb56b"
 }
} as const;
export type HolidayProfile={track:HolidayTrack;style:string;color:string;trim:string};
export function holidayProfile(id:string|null|undefined):HolidayProfile{return HOLIDAY_PROFILES[id as keyof typeof HOLIDAY_PROFILES]||HOLIDAY_PROFILES['rice-thief'];}
export type MotionCue='step'|'swish'|'land'|'chime'|'cardFlip'|'splash'|'hit'|'digit'|'danceBeat';
export function motionEvent(id:string,t:number,duration:number,count:number):{key:number;cue:MotionCue}|null{
 if(t<0||t>=duration||duration<=0)return null;const span=duration/Math.max(1,count);
 switch(id){
 case 'count-fish':{const gap=Math.min(.76,(duration-4.3)/Math.max(1,count-1));return {key:Math.min(count-1,Math.floor(t/Math.max(.08,gap))),cue:'splash'};}
 case 'number-combo':{const k=Math.floor(t/Math.min(1.5,(duration-.4)/Math.max(1,count)));return k<count?{key:k,cue:'digit'}:null;}
 case 'missing-card':return t>=duration*.48?{key:1,cue:'cardFlip'}:null;
 case 'target':{const k=Math.floor((t-.63)/.35);return k>=0&&k<count?{key:k,cue:'hit'}:null;}
 case 'can-can':case 'dance-dance':return {key:Math.min(count-1,Math.floor(t/Math.max(.1,span))),cue:'danceBeat'};
 case 'sprint':return t<duration*.73?{key:Math.floor(t/.35),cue:'step'}:{key:10000,cue:'land'};
 case 'stepping-stones':return {key:Math.min(count-1,Math.floor(t/Math.max(.1,span))),cue:'chime'};
 default:return null;
 }
}
