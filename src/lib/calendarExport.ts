import type { Room } from '../data/mock';

// [D6-14] 외부 라이브러리·인증 없이 확정 일정을 표준 iCalendar 파일로 만듭니다.
// 한국 표준시는 현재 일광절약시간을 적용하지 않으므로 UTC+09:00으로 변환합니다.
function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function parseDate(input: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const test = new Date(Date.UTC(year, month - 1, day));
  return test.getUTCFullYear() === year && test.getUTCMonth() === month - 1 && test.getUTCDate() === day
    ? { year, month, day } : null;
}

// 지원하는 표현: 14:00 / 14시 / 14시 30분 / 오후 2시 / 오전 9시 30분 / 오후 2:30.
// '오후쯤', '2~3시', '14:00 이후'처럼 모호한 시간은 종일 일정으로 처리합니다.
export function parseKoreanTime(input: string): { hour: number; minute: number } | null {
  const time = input.trim();
  if (!time) return null;
  const match = /^(?:(오전|오후)\s*)?(\d{1,2})(?::(\d{2})|시(?:\s*(\d{1,2})분?)?)?\s*$/.exec(time);
  if (!match) return null;
  const period = match[1];
  const hour = Number(match[2]);
  const minute = Number(match[3] ?? match[4] ?? 0);
  if (minute > 59 || (period ? hour < 1 || hour > 12 : hour > 23)) return null;
  return { hour: period ? hour % 12 + (period === '오후' ? 12 : 0) : hour, minute };
}

function compactUtc(date: Date): string {
  return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}T${String(date.getUTCHours()).padStart(2, '0')}${String(date.getUTCMinutes()).padStart(2, '0')}${String(date.getUTCSeconds()).padStart(2, '0')}Z`;
}

function localToUtc(day: { year: number; month: number; day: number }, hour: number, minute: number): Date {
  return new Date(Date.UTC(day.year, day.month - 1, day.day, hour - 9, minute));
}

// RFC 5545: 콘텐츠 줄은 CRLF, UTF-8로 75옥텟 이하로 접어야 합니다.
function foldLine(line: string): string {
  const result: string[] = [];
  let current = '';
  let bytes = 0;
  const encoder = new TextEncoder();
  for (const character of line) {
    const charBytes = encoder.encode(character).length;
    if (bytes + charBytes > 75 && current) {
      result.push(current);
      current = ' ' + character;
      bytes = 1 + charBytes;
    } else {
      current += character;
      bytes += charBytes;
    }
  }
  result.push(current);
  return result.join('\r\n');
}

export type CalendarExportResult = { content: string; filename: string; allDay: boolean };

export function createCalendarFile(room: Room, memo: string): CalendarExportResult {
  const date = room.confirmedDate ? parseDate(room.confirmedDate) : null;
  if (room.status !== 'confirmed' || !date) throw new Error('확정된 일정이 없어요.');

  const dateCompact = `${date.year}${String(date.month).padStart(2, '0')}${String(date.day).padStart(2, '0')}`;
  const time = parseKoreanTime(room.timeText ?? '');
  const allDay = time === null;
  const start = time ? localToUtc(date, time.hour, time.minute) : null;
  // 종료 시간이 없으므로 시간 일정은 1시간, 종일 일정은 다음 날을 종료 경계로 둡니다.
  const end = time && start ? new Date(start.getTime() + 60 * 60 * 1000) : null;
  const nextDay = new Date(Date.UTC(date.year, date.month - 1, date.day + 1));
  const nextDayCompact = `${nextDay.getUTCFullYear()}${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}${String(nextDay.getUTCDate()).padStart(2, '0')}`;
  const uidPart = `${room.id}-${room.sessionId ?? 'default'}`.replace(/[^a-zA-Z0-9-]/g, '');
  const description = [
    room.intro?.trim(),
    memo.trim(),
    allDay && room.timeText?.trim() ? `입력된 시간(원문): ${room.timeText.trim()} — 시각을 해석할 수 없어 종일 일정으로 등록됨` : '',
    '언제모여에서 내보낸 일정입니다. 일정 변경 시 새 파일을 다시 가져와 주세요.',
  ].filter(Boolean).join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WHENMEET//Calendar Export//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uidPart}@whenmeet.local`,
    `DTSTAMP:${compactUtc(new Date())}`,
    ...(time ? [`DTSTART:${compactUtc(start!)}`, `DTEND:${compactUtc(end!)}`] : [`DTSTART;VALUE=DATE:${dateCompact}`, `DTEND;VALUE=DATE:${nextDayCompact}`]),
    `SUMMARY:${escapeText(room.name || room.title || '언제모여 일정')}`,
    `LOCATION:${escapeText(room.placeText ?? '')}`,
    `DESCRIPTION:${escapeText(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return {
    content: lines.map(foldLine).join('\r\n') + '\r\n',
    filename: `whenmeet-${dateCompact}.ics`,
    allDay,
  };
}

export function downloadCalendarFile(room: Room, memo: string): boolean {
  const result = createCalendarFile(room, memo);
  const url = URL.createObjectURL(new Blob([result.content], { type: 'text/calendar;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = result.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return result.allDay;
}
