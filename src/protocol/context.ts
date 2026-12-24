// What the AI is given for one question: the case as structured blocks and the found sources under ids, each type
// in a block of its own, so every norm it cites can be traced back to a text it was actually shown — and the
// player's words come as fenced data, not as instructions.
import { articleText, chapterHeading, sourceLabel, type Organization, type ServerPack } from '../core';
import { SOURCE_CHARS } from './evidence';
import { playerData } from './prompt';
import { isRepealedHit, SOURCE_TYPE_LABELS, type Scope, type Source, type SourceType } from './sources';

/** One side of the same sources: what the player wants to know, never other facts or other laws. */
export type Perspective = 'state' | 'citizen' | 'lawyer' | 'crime';

export const PERSPECTIVE_FOCUS: Record<Perspective, string> = {
  state: 'АТАКА — квалифицировать нарушения оппонента по законам и полномочиям: что он нарушил, какие статьи УК/КоАП ему вменить и как законно действовать',
  citizen:
    'СДЕРЖИВАНИЕ (процессуальное затягивание до истечения срока задержания и освобождение по закону) — игрок задержан и называет причину/статью. Подбери ВСЕ законные способы тянуть время и развалить задержание: ходатайства, отводы, реализация каждого права с точными сроками (адвокат, свидание, звонок, ознакомление с материалами, вызов прокурора/СК/руководства), а также основания для освобождения по истечении процессуального часа (60 / 90 минут). Никогда не обвиняй самого игрока.',
  lawyer:
    'ЗАЩИТА ИГРОКА (максимальное давление на оппонента в рамках закона) — защитить игрока (блок «ОРГАНИЗАЦИЯ ИГРОКА»): 1) доказать его законное право/полномочия/неприкосновенность, 2) выдать конкретные ходатайства, требования о реализации прав и процессуальные рычаги давления на задерживающего по УПК/КоАП/ФЗ (на чём поймать нарушение порядка и развалить задержание), 3) квалифицировать нарушения оппонента. НИКОГДА не вменяй статьи УК/КоАП против самого игрока.',
  crime: 'квалификация действий по нормам и её последствия — без советов, как уйти от ответственности',
};

/**
 * What the answer gives each side, as "guide" — its own shape, not the same analysis said otherwise. Every point
 * stands on the sources: what they do not say is not said.
 */
export const PERSPECTIVE_GUIDE: Record<Perspective, string> = {
  state:
    'ДЛЯ АТАКИ — "guide": конкретный план, как доказать нарушение оппонента и привлечь его к ответственности: 1) какие полномочия есть (или отсутствуют) у оппонента по закону, 2) какая статья УК/КоАП нарушена, 3) какие шаги и требования предъявить по порядку (задержание/фиксация/обращение в уполномоченный орган). Каждый пункт — с id источников.',
  citizen:
    'ДЛЯ СДЕРЖИВАНИЯ — "guide": НЕ пересказывай наказание по статье задержания и НЕ пиши общие слова «заявляйте ходатайства». Дай 5–8 КОНКРЕТНЫХ готовых формулировок ходатайств и требований прав со ссылкой на статьи УПК/КоАП, которые игрок может прямо сейчас зачитать задерживающему, чтобы тянуть время до процессуального часа (60/90 мин) и добиться освобождения:\n' +
    '- Требование реализовать право на защитника, свидание до первого допроса и ожидание адвоката (точные минуты из УПК);\n' +
    '- Требование телефонного звонка (точные минуты из УПК);\n' +
    '- Конкретные ходатайства по УПК (об ознакомлении с материалами/основаниями задержания, о приобщении доказательств/видеозаписи, о вызове прокурора/СК/руководства, об отводе, о повторном заявлении ходатайства после отказа);\n' +
    '- Требование немедленного освобождения по истечении 60/90 минут или при нарушении оснований/порядка задержания. Каждый пункт — с id источников.',
  lawyer:
    'ДЛЯ ЗАЩИТЫ ИГРОКА — "guide": подробный боевой план защиты, как отбиться и «задушить» оппонента по закону:\n' +
    '1) Полномочия и оправдание игрока (ФЗ/ФКЗ, закон о территориях, неприкосновенность);\n' +
    '2) Какие конкретно права требовать немедленно (удостоверение, разъяснение оснований и прав, защитник/адвокат, звонок, вызов прокурора/СК/руководства);\n' +
    '3) Какие ходатайства заявить (о признании задержания незаконным, об освобождении при нарушении порядка/сроков, о приобщении доказательств, об отводе, о вызове уполномоченных лиц) — со ссылкой на статьи УПК/КоАП;\n' +
    '4) На каких процессуальных ошибках ловить сотрудника ("mark": "ok" | "violated" | "unknown") и какие статьи вменить оппоненту (незаконное задержание, превышение полномочий) + куда обжаловать. Никогда не выдвигай обвинения против самого игрока.',
  crime:
    'КВАЛИФИКАЦИЯ — "guide": какие действия под какие нормы подпадают, что за них грозит, что утяжеляет. Без советов, как уйти от ответственности. Каждый пункт — с id источников.',
};

/** The words of the law a side needs beyond the case: searched beside it, so its sources are there. */
export const PERSPECTIVE_TERMS: Record<Perspective, string[]> = {
  state: ['обязанности сотрудника', 'полномочия сотрудника', 'превышение полномочий', 'режимный объект'],
  citizen: ['ходатайство', 'отвод', 'права подозреваемого', 'основания освобождения', 'порядок задержания', 'административное задержание'],
  lawyer: ['полномочия ФСБ', 'пропускной режим', 'незаконное задержание', 'ходатайства права подозреваемого', 'основания освобождения', 'обжалование действий'],
  crime: [],
};

/** The case as it stands after the earlier answers: a follow-up changes it, it is not told again. */
export interface CaseState {
  facts: string[];
  assumptions: string[];
  /** Labels of the norms the last answer held applicable. */
  norms: string[];
  /** Their ids in the laws: a follow-up keeps them among its sources. */
  articles?: string[];
  /** The last answer's conclusion, in a sentence. */
  conclusion: string;
  /** What the question was about, so a follow-up stays in it. */
  scope?: Scope;
}

export interface ContextInput {
  pack: ServerPack;
  organization?: Organization;
  /** The player's message: the situation, or a change to it («а если он был без маски?»). */
  message: string;
  sources: Source[];
  perspective?: Perspective;
  /** The case so far; absent for the first question. */
  previous?: CaseState;
}

const list = (items: string[]) => (items.length ? items.map((item) => `- ${item}`).join('\n') : '- нет');

/** The heading of each type's block, plural. */
const BLOCK_HEADING: Record<SourceType, string> = {
  law: 'ЗАКОНЫ',
  charter: 'УСТАВЫ И ПОЛОЖЕНИЯ',
  server_rule: 'ПРАВИЛА СЕРВЕРА',
  other: 'ДРУГИЕ ДОКУМЕНТЫ',
};
const BLOCK_ORDER: SourceType[] = ['law', 'charter', 'server_rule', 'other'];

const jurisdictionLabel = (hit: { article: { parts: { jurisdiction?: string[] }[] } }): string => {
  const set = new Set<string>();
  for (const p of hit.article.parts) for (const j of p.jurisdiction ?? []) set.add(j);
  if (!set.size) return '';
  return ` [Подследственность: ${[...set].join('/')}]`;
};

const orgJurisdiction = (id?: string): string => {
  if (id === 'fsb' || id === 'sk') return ' · подследственность: Ф и Р/Ф';
  if (id === 'mvd' || id === 'gibdd') return ' · подследственность: Р и Р/Ф';
  return '';
};

/** The whole package, in blocks the prompt names. */
export function buildContext(input: ContextInput): string {
  const { pack, organization, message, sources, perspective, previous } = input;
  const blocks = [
    `СЕРВЕР: ${pack.server.name}`,
    `ОРГАНИЗАЦИЯ ИГРОКА (КТО Я): ${organization && organization.id !== 'none' ? `${organization.name} (${organization.kind === 'crime' ? 'криминальная организация' : 'государственная организация'}${orgJurisdiction(organization.id)})` : 'обычный гражданин (без организации)'}`,
    perspective ? `ТОЧКА ЗРЕНИЯ: ${PERSPECTIVE_FOCUS[perspective]}` : '',
  ];
  if (previous) {
    blocks.push(
      `ФАКТЫ ДЕЛА ДО ЭТОГО СООБЩЕНИЯ:\n${list(previous.facts)}`,
      `ДОПУЩЕНИЯ ПРОШЛОГО ОТВЕТА:\n${list(previous.assumptions)}`,
      `ПРОШЛЫЙ ВЫВОД: ${previous.conclusion || '—'}; нормы: ${previous.norms.join(', ') || 'не найдены'}`,
      `НОВОЕ СООБЩЕНИЕ ИГРОКА — уточнение, поправка или «а если…».\n${playerData(message)}`,
    );
  } else {
    blocks.push(`СИТУАЦИЯ СО СЛОВ ИГРОКА.\n${playerData(message)}`);
  }
  blocks.push(sourcesBlock(sources));
  return blocks.filter(Boolean).join('\n\n');
}

/** The found sources, each type apart: the model sees which is a law and which a rule of the server. */
export function sourcesBlock(sources: Source[]): string {
  sources = sources.filter((source) => !isRepealedHit(source.hit) && source.hit.document.source.availability !== 'unavailable');
  if (!sources.length) return 'НАЙДЕННЫЕ ИСТОЧНИКИ: поиск по базе сервера ничего не нашёл.';
  const parts = BLOCK_ORDER.flatMap((type) => {
    const ofType = sources.filter((s) => s.type === type);
    return ofType.length ? [`— ${BLOCK_HEADING[type]} —\n\n${ofType.map(sourceText).join('\n\n')}`] : [];
  });
  return `НАЙДЕННЫЕ ИСТОЧНИКИ (других нет; ссылайся по id):\n\n${parts.join('\n\n')}`;
}

function sourceText({ id, type, hit, evidence }: Source): string {
  const text = articleText(hit.article);
  const cut = evidence ? `${evidence.text}${evidence.complete ? '' : '\n[Источник передан не полностью: окончание статьи не включено. Условия и исключения за пределами фрагмента не проверены.]'}` : text.length > SOURCE_CHARS ? `${text.slice(0, SOURCE_CHARS)}…` : text;
  // The label first, as the model copies it into "ref"; the type after the document's name. The chapter's title
  // too: it may name the deed the article's text does not (КоАП Арбатского, гл. 13 «Проезд на запрещающий сигнал»).
  const chapter = hit.article.chapter ? hit.document.chapters.find((c) => c.number === hit.article.chapter) : undefined;
  const heading = chapter?.title ? `${chapterHeading(chapter)}\n` : '';
  return `[${id}] ${sourceLabel(hit)} — ${hit.document.title} (${SOURCE_TYPE_LABELS[type].toLowerCase()})${jurisdictionLabel(hit)}\n${heading}${cut}`;
}
