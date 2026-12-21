// 주 이름 → 앱에서 쓰는 약자
export const STATE_CODES: Record<string, string> = {
  'New South Wales': 'NSW',
  Victoria: 'VIC',
  Queensland: 'QLD',
  'Western Australia': 'WA',
  'South Australia': 'SA',
  Tasmania: 'TAS',
  'Northern Territory': 'NT',
  'Australian Capital Territory': 'ACT',
};

// 목록·상세에서 같이 내려줄 지역 정보 (도시 → 주)
export const withRegion = {
  region: {
    select: {
      id: true,
      name: true,
      parent: { select: { id: true, name: true } },
    },
  },
} as const;

type WithRegion = { region: { name: string; parent: { name: string } | null } };

export function withStateCode<T extends WithRegion>(quest: T) {
  const state = quest.region.parent?.name ?? quest.region.name;
  return { ...quest, stateCode: STATE_CODES[state] ?? null };
}

// 호주 동부 기준 오늘 (YYYY-MM-DD를 UTC 자정 Date로)
export function today() {
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Sydney',
  }).format(new Date());
  return new Date(day);
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86_400_000);
}

// 그 달에 하루라도 진행하는 퀘스트
export function monthRange(year?: number, month?: number) {
  if (!year || !month) return {};
  return {
    startDate: { lte: new Date(Date.UTC(year, month, 0)) },
    AND: { endDate: { gte: new Date(Date.UTC(year, month - 1, 1)) } },
  };
}
