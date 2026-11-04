import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Room } from '../data/mock';

// [데모 저장소] v1.1부터 빈 모임 목록으로 시작합니다.
// 기존 v0.8~v1.0 데모 저장소는 최초 실행 시 한 번만 정리합니다.
const ROOMS_KEY = 'whenmeet-demo-rooms-v11';
const OLD_ROOMS_KEY = 'whenmeet-demo-rooms-v08';
const RESET_MARKER = 'whenmeet-rooms-reset-v11';
const IDENTITIES_KEY = 'whenmeet-tab-identities-v09';

type Store = {
  rooms: Room[];
  createRoom: (room: Room) => void;
  replaceRoomsFromServer: (rooms: Room[], identities: Record<string,string>) => void;
  updateRoom: (id: string, modify: (room: Room) => Room) => void;
  getMyMemberId: (roomId: string) => string | null;
  setMyMemberId: (roomId: string, memberId: string) => void;
};

const Ctx = createContext<Store | null>(null);

// [기존 방 초기화] 최초 한 번만 오래된 브라우저 데모 모임을 모두 지웁니다.
// 이후 사용자가 만드는 새 모임은 v1.1 저장소에 보존됩니다.
function loadRooms(): Room[] {
  try {
    if (localStorage.getItem(RESET_MARKER) !== 'done') {
      localStorage.removeItem(OLD_ROOMS_KEY);
      localStorage.removeItem(ROOMS_KEY);
      sessionStorage.removeItem(IDENTITIES_KEY);
      localStorage.setItem(RESET_MARKER, 'done');
      return [];
    }

    const raw = localStorage.getItem(ROOMS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Room[]) : [];
  } catch {
    return [];
  }
}

export function RoomsProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>(loadRooms);

  // [모임 저장] DB 연동 전까지 이 브라우저에서만 유지됩니다.
  useEffect(() => {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
  }, [rooms]);

  // [탭별 접속자] 다른 탭의 참여자 계정을 덮어쓰지 않도록 분리합니다.
  const [identities, setIdentities] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(IDENTITIES_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const getMyMemberId = (roomId: string) => identities[roomId] ?? null;

  const setMyMemberId = (roomId: string, memberId: string) => {
    setIdentities((previous) => {
      const next = { ...previous, [roomId]: memberId };
      sessionStorage.setItem(IDENTITIES_KEY, JSON.stringify(next));
      return next;
    });
  };

  // [탭 동기화] 같은 브라우저 다른 탭에서 추가한 모임을 반영합니다.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== ROOMS_KEY) return;
      try {
        const parsed: unknown = event.newValue ? JSON.parse(event.newValue) : [];
        setRooms(Array.isArray(parsed) ? (parsed as Room[]) : []);
      } catch {
        // 데이터가 유효하지 않으면 현재 상태를 유지합니다.
      }
    };

    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  // [서버 조회 캐시] 동일한 방이 이미 있으면 기존 데이터를 우선 보존해 중복 카드를 방지합니다.
  const createRoom = (room: Room) => setRooms((previous) => {
    if (previous.some((item) => item.id === room.id)) return previous;
    return [room, ...previous];
  });
  const updateRoom = (id: string, modify: (room: Room) => Room) => {
    setRooms((previous) => previous.map((room) => (room.id === id ? modify(room) : room)));
  };

  // [D6-07] 권한 및 목록은 조회된 서버 정보를 기준으로 덮어씁니다.
  const replaceRoomsFromServer = (nextRooms:Room[], nextIds:Record<string,string>) => {
    setRooms(nextRooms);
    setIdentities(nextIds);
    sessionStorage.setItem(IDENTITIES_KEY,JSON.stringify(nextIds));
  };

  return (
    <Ctx.Provider value={{ rooms, createRoom, replaceRoomsFromServer, updateRoom, getMyMemberId, setMyMemberId }}>
      {children}
    </Ctx.Provider>
  );
}

export function useRooms() {
  const value = useContext(Ctx);
  if (!value) throw new Error('RoomsProvider 누락');
  return value;
}
