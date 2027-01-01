import {Gift, Sunrise, Gamepad2, Palette} from 'lucide-react';
import {ROOM_THEMES, roomTheme, type RoomTheme} from './roomTheme';

export const themes = {
  'year-end': {name:'송년회', heading:'우리 가족 송년회', footer:'함께 웃으며 한 해를 마무리해요', special:'YEAR-END SPECIAL', icon: Gift},
  'new-year': {name:'신년회', heading:'우리 가족 신년회', footer:'새해 복 많이 받으세요!', special:'NEW YEAR SPECIAL', icon: Sunrise},
  classic: {name:'일반', heading:'일반 테마', footer:'함께 웃고, 함께 도전하는 시간', special:'GAME SHOW', icon: Gamepad2},
} as const;

export function RoomThemeTag({theme}:{theme?:RoomTheme}) {
  const id=roomTheme(theme);
  return <span className="room-theme-tag" data-event={id}>{themes[id].name}</span>;
}

type Props = {value:RoomTheme; onChange:(theme:RoomTheme)=>void; disabled?:boolean};

export function WelcomeThemes({value,onChange,disabled}:Props) {
  return <div className="welcome-themes" role="group" aria-label="시작 화면 테마">
    {ROOM_THEMES.map(id=>{
      const {icon:Icon,name}=themes[id];
      return <button type="button" key={id} disabled={disabled} aria-pressed={id===value} onClick={()=>onChange(id)}>
        <Icon size={16} aria-hidden="true"/>{name}
      </button>;
    })}
  </div>;
}

export function RoomThemePicker({value,onChange,disabled}:Props) {
  return <div className="room-theme-picker">
    <Palette size={16} aria-hidden="true"/>
    <select aria-label="게임방 테마" title="게임방 테마 선택" value={value} disabled={disabled} onChange={e=>onChange(roomTheme(e.target.value))}>
      {ROOM_THEMES.map(id=><option key={id} value={id}>{themes[id].name}</option>)}
    </select>
  </div>;
}
