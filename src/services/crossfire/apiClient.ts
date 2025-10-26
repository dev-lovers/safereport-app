import { Occurrence } from '@types';
import Constants from 'expo-constants';

type HttpQuery = Record<
  string,
  string | number | boolean | (string | number | boolean)[] | null | undefined
>;

type State = { id: string; name: string };
type City = { id: string; name: string; state: State };

type Pagination = {
  page: number;
  take: number;
  itemCount: number;
  pageCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
};

type OccurrenceResponse = { pageMeta: Pagination; data: Occurrence[] };

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, any>;

const DEFAULT_BASE = 'https://api-service.fogocruzado.org.br/api/v2';
const RAW_BASE = process.env.EXPO_PUBLIC_CROSSFIRE_API_URL ?? DEFAULT_BASE;

const CCF = {
  baseURL: RAW_BASE.replace(/\/+$/, ''),
  googleKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
  email: (process.env.EXPO_PUBLIC_CROSSFIRE_API_EMAIL as string | undefined) || undefined,
  password: (extra.CROSSFIRE_API_PASSWORD as string | undefined) || undefined,
  timeoutMs: 15000,
  take: 1000,
  daysBack: 90,
  order: 'DESC' as 'ASC' | 'DESC',
};

const AUTH = {
  token: null as string | null,
  expiresAt: null as number | null,
};

/*export function configureCrossFireFallback(
  opts: Partial<Omit<typeof CCF, 'baseURL' | 'googleKey' | 'email' | 'password'>> &
    Partial<Pick<typeof CCF, 'baseURL' | 'googleKey' | 'email' | 'password'>>,
) {
  Object.assign(CCF, opts);
}*/

export async function fetchOccurrences(lat: number, lng: number): Promise<OccurrenceResponse> {
  const finalDate = toYMD(new Date());
  const initialDate = toYMD(addDays(new Date(), -CCF.daysBack));

  const { city, stateUF } = await reverseGeocodeGoogle(lat, lng);
  if (!city || !stateUF) {
    throw new Error('Não foi possível determinar cidade/estado via Google Geocoding.');
  }

  await ensureToken();

  const states = await httpGet<State[]>('/states');
  const st = states.find(s => normalize(s.name).endsWith(normalizeStateNameOrUF(stateUF)));
  if (!st) throw new Error(`Estado não encontrado no Fogo Cruzado: ${stateUF}`);

  const cities = await httpGet<City[]>('/cities', {
    stateId: st.id,
    cityName: city.toUpperCase(),
  });
  const ct =
    cities.find(c => normalize(c.name) === normalize(city)) ||
    cities.find(c => normalize(c.name).includes(normalize(city)));
  if (!ct) throw new Error(`Cidade não encontrada no Fogo Cruzado: ${city} (${st.name})`);

  const raw = await httpGet<any>('/occurrences', {
    order: CCF.order,
    page: 1,
    take: CCF.take,
    idState: st.id,
    idCities: [ct.id],
    initialdate: initialDate,
    finaldate: finalDate,
  });

  const pageMeta: Pagination = raw?.pageMeta ?? {
    page: 1,
    take: CCF.take,
    itemCount: Array.isArray(raw) ? raw.length : raw?.data?.length ?? 0,
    pageCount: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  };

  const data: Occurrence[] = Array.isArray(raw) ? raw : raw?.data ?? [];

  return { pageMeta, data };
}

async function ensureToken() {
  if (AUTH.token && tokenIsValid()) return;
  if (!CCF.email || !CCF.password) {
    throw new Error(
      'Credenciais ausentes. Configure EXPO_PUBLIC_CROSSFIRE_API_EMAIL e defina CROSSFIRE_API_PASSWORD em extra no app.config.ts.',
    );
  }
  await login();
}

function tokenIsValid() {
  if (AUTH.expiresAt == null) return true;
  const now = Date.now();
  return now < AUTH.expiresAt - 30000;
}

async function login() {
  const { email, password } = CCF;
  const res = await httpAuth('POST', '/auth/login', { email, password });
  const payload = (res as any)?.data ?? res;
  const accessToken: string | undefined = payload?.accessToken;
  const expiresIn: number | undefined = payload?.expiresIn;
  if (!accessToken) throw new Error('Falha ao autenticar no Fogo Cruzado.');
  AUTH.token = accessToken;
  AUTH.expiresAt = typeof expiresIn === 'number' ? Date.now() + expiresIn * 1000 : null;
}

async function refresh(): Promise<boolean> {
  if (!AUTH.token) return false;
  try {
    const res = await httpAuth('POST', '/auth/refresh', undefined, AUTH.token);
    const payload = (res as any)?.data ?? res;
    const accessToken: string | undefined = payload?.accessToken;
    const expiresIn: number | undefined = payload?.expiresIn;
    if (!accessToken) return false;
    AUTH.token = accessToken;
    AUTH.expiresAt = typeof expiresIn === 'number' ? Date.now() + expiresIn * 1000 : null;
    return true;
  } catch {
    AUTH.token = null;
    AUTH.expiresAt = null;
    return false;
  }
}

async function httpGet<T = any>(path: string, query?: HttpQuery): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CCF.timeoutMs);
  const url = composeURL(path, query);

  const doFetch = async () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'SafeReport/ReactNative',
    };
    if (AUTH.token) headers.Authorization = `Bearer ${AUTH.token}`;

    const res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
    const text = await res.text();

    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    return { res, parsed };
  };

  try {
    let { res, parsed } = await doFetch();

    if (res.status === 401) {
      const recovered = await refresh();
      if (recovered) {
        ({ res, parsed } = await doFetch());
      }
    }

    if (!res.ok) {
      const msg = parsed?.msg || parsed?.message || `HTTP ${res.status}`;
      throw Object.assign(new Error(msg), { status: res.status, url, body: parsed });
    }

    return parsed?.data ?? parsed ?? null;
  } finally {
    clearTimeout(timer);
  }
}

async function httpAuth(
  method: 'POST',
  path: string,
  body?: Record<string, any>,
  useTokenRaw?: string | null,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CCF.timeoutMs);
  const url = new URL(CCF.baseURL + (path.startsWith('/') ? path : `/${path}`)).toString();
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'SafeReport/ReactNative',
    };
    if (useTokenRaw) headers.Authorization = `Bearer ${useTokenRaw}`;

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!res.ok) {
      const msg = parsed?.msg || parsed?.message || `HTTP ${res.status}`;
      throw Object.assign(new Error(msg), { status: res.status, url, body: parsed });
    }

    return parsed?.data ?? parsed;
  } finally {
    clearTimeout(timer);
  }
}

async function reverseGeocodeGoogle(
  lat: number,
  lng: number,
): Promise<{ city?: string; stateUF?: string }> {
  if (!CCF.googleKey)
    throw new Error('Faltou EXPO_PUBLIC_GOOGLE_MAPS_API_KEY para o Google Geocoding.');
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('latlng', `${lat},${lng}`);
  url.searchParams.set('key', String(CCF.googleKey));
  url.searchParams.set('language', 'pt-BR');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CCF.timeoutMs);

  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    const json = await res.json();
    if (json.status !== 'OK') {
      throw new Error(`Erro no Geocoding do Google: ${json.error_message || json.status}`);
    }

    const first = json.results?.[0];
    const components = first?.address_components ?? [];

    let city: string | undefined;
    let stateUF: string | undefined;

    for (const c of components) {
      if (c.types.includes('administrative_area_level_1')) {
        stateUF = c.short_name;
      }
      if (c.types.includes('administrative_area_level_2')) {
        city = c.long_name;
      }
    }
    if (!city) {
      const locality = components.find((c: any) => c.types.includes('locality'));
      if (locality) city = locality.long_name;
    }
    if (!city) {
      const sub = components.find(
        (c: any) => c.types.includes('sublocality') || c.types.includes('postal_town'),
      );
      if (sub) city = sub.long_name;
    }

    return { city, stateUF };
  } finally {
    clearTimeout(timer);
  }
}

function composeURL(path: string, query?: HttpQuery) {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(CCF.baseURL + clean);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (Array.isArray(v)) v.forEach(item => url.searchParams.append(k, String(item)));
      else url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

function normalize(input: string) {
  return input
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .trim();
}

function normalizeStateNameOrUF(value: string) {
  const UF_TO_NAME: Record<string, string> = {
    AC: 'ACRE',
    AL: 'ALAGOAS',
    AP: 'AMAPA',
    AM: 'AMAZONAS',
    BA: 'BAHIA',
    CE: 'CEARA',
    DF: 'DISTRITO FEDERAL',
    ES: 'ESPIRITO SANTO',
    GO: 'GOIAS',
    MA: 'MARANHAO',
    MT: 'MATO GROSSO',
    MS: 'MATO GROSSO DO SUL',
    MG: 'MINAS GERAIS',
    PA: 'PARA',
    PB: 'PARAIBA',
    PR: 'PARANA',
    PE: 'PERNAMBUCO',
    PI: 'PIAUI',
    RJ: 'RIO DE JANEIRO',
    RN: 'RIO GRANDE DO NORTE',
    RS: 'RIO GRANDE DO SUL',
    RO: 'RONDONIA',
    RR: 'RORAIMA',
    SC: 'SANTA CATARINA',
    SP: 'SAO PAULO',
    SE: 'SERGIPE',
    TO: 'TOCANTINS',
  };
  const norm = normalize(value);
  return UF_TO_NAME[norm] ?? norm;
}

function toYMD(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}
