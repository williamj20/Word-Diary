import {
  MAX_INBOX_LIMIT,
  type InboxLimits,
  type InboxResponse,
  type InboxSection,
  type InboxSectionData,
} from '@/types/notification';
import type {
  ConnectionList,
  Profile,
  ProfileConnectionsPage,
  ProfilePageData,
  ProfileSearchResult,
} from '@/types/profile';
import { WordDefinitionSchema } from '@/lib/word';
import type {
  UserWordListEntry,
  WordDefinition,
  WordLookupResponse,
} from '@/types/word';
import sql from '@/lib/dbClient';
import { getCurrentUser } from '@/lib/session';
import { cache } from 'react';

export const ENTRIES_PER_PAGE = 6;
const PROFILE_RESULT_LIMIT = 10;
const CONNECTIONS_PER_PAGE = 25;

type ConnectionCursor = [acceptedAt: string, relatedProfileId: string];
type ConnectionRow = Pick<Profile, 'id' | 'displayName' | 'username'> & {
  acceptedAt: string;
};
type ProfileWithAccess = Profile & { canViewContent: boolean };

interface WordLookupRow extends WordDefinition {
  isInUserList: boolean;
}

// Require the signed-in user's profile before accessing their diary data.
const getRequiredProfile = async () => {
  const profile = await getCurrentProfile();
  if (!profile) {
    throw new Error('Authenticated database access requires a user');
  }

  return profile;
};

// A returned profile belongs to the verified, signed-in user. Null means the
// user is signed out or has not completed onboarding yet.
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const { user } = await getCurrentUser();
  if (!user) {
    return null;
  }
  const [profile] = await sql<Profile[]>`
    select
      id,
      display_name as "displayName",
      username,
      profile_is_public as "isPublic"
    from public.profiles
    where id = ${user.id}
    limit 1
  `;

  return profile ?? null;
});

// The profile being viewed is aliased as p in each query.
const canViewProfileContent = (viewerId: string | null) => {
  if (viewerId === null) {
    return sql`p.profile_is_public`;
  }
  return sql`(
    p.profile_is_public or p.id = ${viewerId}::uuid or exists (
      select 1 from public.profile_follows f
      where f.followed_id = p.id and f.follower_id = ${viewerId}::uuid
        and f.status = 'accepted'
    )
  )`;
};

export const getProfileByUsername = async (
  username: string,
  viewerId: string | null
): Promise<ProfileWithAccess | null> => {
  const [profile] = await sql<ProfileWithAccess[]>`
    select
      p.id, p.display_name as "displayName", p.username,
      p.profile_is_public as "isPublic",
      ${canViewProfileContent(viewerId)} as "canViewContent"
    from public.profiles p
    where p.username = ${username.toLowerCase()}
  `;

  return profile ?? null;
};

export const getProfilePageByUsername = async (
  username: string,
  viewerId: string | null
): Promise<ProfilePageData | null> => {
  const [profile] = await sql<ProfilePageData[]>`
    select
      p.id,
      p.display_name as "displayName",
      p.username,
      p.profile_is_public as "isPublic",
      (select count(*)::int from public.profile_follows
       where followed_id = p.id and status = 'accepted') as "followerCount",
      (select count(*)::int from public.profile_follows
       where follower_id = p.id and status = 'accepted') as "followingCount",
      (select status from public.profile_follows
       where follower_id = ${viewerId} and followed_id = p.id) as "viewerFollowStatus"
    from public.profiles p
    where p.username = ${username.toLowerCase()}
  `;

  return profile ?? null;
};

export const getProfileConnections = async (
  username: string,
  list: ConnectionList,
  cursor?: ConnectionCursor
): Promise<ProfileConnectionsPage | 'not-found' | 'private'> => {
  const { user } = await getCurrentUser();
  const [ownerColumn, relatedColumn] =
    list === 'followers'
      ? [sql`f.followed_id`, sql`f.follower_id`]
      : [sql`f.follower_id`, sql`f.followed_id`];
  // Bind the JSON timestamp as text so PostgreSQL compares all six fractional digits.
  const beforeCursor = cursor
    ? sql`and (f.accepted_at, ${relatedColumn}) < (${cursor[0]}::text::timestamptz, ${cursor[1]}::uuid)`
    : sql``;

  // A private list returns NULL. A visible list with no matching rows returns [].
  const [profile] = await sql<{ connections: ConnectionRow[] | null }[]>`
    select case when ${canViewProfileContent(user?.id ?? null)} then (
      select coalesce(json_agg(connection), '[]'::json)
      from (
        select related.id, related.display_name as "displayName", related.username,
          f.accepted_at as "acceptedAt"
        from public.profile_follows f
        join public.profiles related on related.id = ${relatedColumn}
        where ${ownerColumn} = p.id and f.status = 'accepted' ${beforeCursor}
        order by f.accepted_at desc, ${relatedColumn} desc
        limit ${CONNECTIONS_PER_PAGE + 1}
      ) connection
    ) end as connections
    from public.profiles p
    where p.username = ${username.toLowerCase()}
  `;
  if (!profile) {
    return 'not-found';
  }
  const { connections } = profile;
  if (connections === null) {
    return 'private';
  }

  const last = connections[CONNECTIONS_PER_PAGE - 1];
  return {
    profiles: connections
      .slice(0, CONNECTIONS_PER_PAGE)
      .map(({ id, displayName, username }) => ({ id, displayName, username })),
    nextCursor:
      connections.length > CONNECTIONS_PER_PAGE
        ? `${last.acceptedAt}~${last.id}`
        : null,
  };
};

// One projection serves lookup, public diaries and flashcards.
const meaningJson = () => sql`jsonb_build_object(
  'id', wm.id,
  'definitionHeadword', wm.definition_headword,
  'matchKind', wm.match_kind,
  'searchedWordPartOfSpeech', wm.searched_word_part_of_speech,
  'definitionPartOfSpeech', wm.definition_part_of_speech,
  'definitions', wm.definitions,
  'pronunciationWord', wm.pronunciation_word,
  'pronunciationText', wm.pronunciation_text,
  'pronunciationUrl', wm.pronunciation_url
)`;

// Prefix PostgreSQL LIKE/ILIKE metacharacters with the default backslash
// escape character so user-entered `\`, `%`, and `_` are matched literally.
const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, character => `\\${character}`);

export const searchProfiles = async (
  query: string
): Promise<ProfileSearchResult> => {
  const prefix = query.trim().replace(/^@/, '');
  if (prefix.length < 2) {
    return { status: 'too-short' };
  }
  if (!/^[a-zA-Z0-9_]{2,30}$/.test(prefix)) {
    return { status: 'invalid' };
  }

  // Handles are stored in lowercase. In C order an exact handle sorts before
  // every longer handle with that prefix, using the same index for both steps.
  const pattern = `${escapeLikePattern(prefix.toLowerCase())}%`;
  const matches = await sql<Pick<Profile, 'displayName' | 'username'>[]>`
    select display_name as "displayName", username
    from public.profiles
    where username collate "C" like ${pattern}
    order by username collate "C"
    limit ${PROFILE_RESULT_LIMIT + 1}
  `;
  return {
    status: 'ready',
    profiles: matches.slice(0, PROFILE_RESULT_LIMIT),
    hasMoreMatches: matches.length > PROFILE_RESULT_LIMIT,
  };
};

// EXISTS keeps a word with multiple matching sources from appearing twice.
const savedWordPredicate = (query: string) => {
  const pattern = `%${escapeLikePattern(query)}%`;
  return sql`(w.word ilike ${pattern} or exists (
    select 1 from public.word_meanings source
    where source.word_id = w.id and source.definition_headword ilike ${pattern}
  ))`;
};

export const getWordLookup = async (
  word: string
): Promise<WordLookupResponse | null> => {
  const profile = await getRequiredProfile();
  const [data] = await sql<WordLookupRow[]>`
    select w.word, meaning_rows.meanings,
      exists (
        select 1 from public.user_words_list uw
        where uw.word_id = w.id and uw.user_id = ${profile.id}
      ) as "isInUserList"
    from public.words w
    cross join lateral (
      select jsonb_agg(${meaningJson()} order by wm.meaning_order) as meanings
      from public.word_meanings wm where wm.word_id = w.id
    ) meaning_rows
    where w.word = ${word.trim().toLowerCase()} and meaning_rows.meanings is not null
    limit 1
  `;
  return data
    ? {
        word: { word: data.word, meanings: data.meanings },
        isInUserList: data.isInUserList,
      }
    : null;
};

export const saveWordDefinition = async (
  input: WordDefinition
): Promise<WordDefinition> => {
  // Reject all invalid content before opening a transaction or creating a word.
  const wordDefinition = WordDefinitionSchema.parse(input);
  await sql.begin(async transaction => {
    const [createdWord] = await transaction<{ id: string }[]>`
      insert into public.words (word) values (${wordDefinition.word})
      on conflict (word) do nothing returning id
    `;
    if (!createdWord) {
      return;
    }
    const meanings = wordDefinition.meanings.map((meaning, index) => ({
      meaning_order: index + 1,
      definition_headword: meaning.definitionHeadword,
      match_kind: meaning.matchKind,
      searched_word_part_of_speech: meaning.searchedWordPartOfSpeech,
      definition_part_of_speech: meaning.definitionPartOfSpeech,
      definitions: meaning.definitions,
      pronunciation_word: meaning.pronunciationWord,
      pronunciation_text: meaning.pronunciationText,
      pronunciation_url: meaning.pronunciationUrl,
    }));
    await transaction`
      insert into public.word_meanings (
        word_id, meaning_order, definition_headword, match_kind,
        searched_word_part_of_speech, definition_part_of_speech, definitions,
        pronunciation_word, pronunciation_text, pronunciation_url
      )
      select ${createdWord.id}::bigint, meaning.*
      from jsonb_to_recordset(${transaction.json(meanings)}::jsonb) as meaning(
        meaning_order integer, definition_headword text,
        match_kind text, searched_word_part_of_speech text, definition_part_of_speech text,
        definitions jsonb, pronunciation_word text,
        pronunciation_text text, pronunciation_url text
      )
    `;
  });
  return wordDefinition;
};

const visibleDiary = (ownerId: string, viewerId: string | null) => sql`
  uw.user_id = ${ownerId}::uuid and exists (
    select 1 from public.profiles p
    where p.id = ${ownerId}::uuid and ${canViewProfileContent(viewerId)}
  )
`;

export const getUserWordsByQuery = async (
  ownerId: string,
  query: string,
  page: number
): Promise<UserWordListEntry[]> => {
  const { user } = await getCurrentUser();
  const [data] = await sql<{ items: UserWordListEntry[] }[]>`
    with page_words as (
      select uw.id, uw.word_id, uw.added_at, w.word
      from public.user_words_list uw
      join public.words w on w.id = uw.word_id
      where ${visibleDiary(ownerId, user?.id ?? null)} and ${savedWordPredicate(query)}
      order by uw.added_at desc, uw.id desc
      limit ${ENTRIES_PER_PAGE} offset ${(page - 1) * ENTRIES_PER_PAGE}
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', page_words.id, 'addedAt', page_words.added_at,
      'word', jsonb_build_object('word', page_words.word, 'meanings', meaning_rows.meanings)
    ) order by page_words.added_at desc, page_words.id desc), '[]'::jsonb) as items
    from page_words
    cross join lateral (
      select coalesce(jsonb_agg(${meaningJson()} order by wm.meaning_order), '[]'::jsonb) as meanings
      from public.word_meanings wm where wm.word_id = page_words.word_id
    ) meaning_rows
  `;
  return data.items;
};

export const getUserWordsPages = async (
  ownerId: string,
  query: string
): Promise<number> => {
  const { user } = await getCurrentUser();
  const [{ totalCount }] = await sql<{ totalCount: string }[]>`
    select count(*) as "totalCount"
    from public.user_words_list uw
    join public.words w on w.id = uw.word_id
    where ${visibleDiary(ownerId, user?.id ?? null)} and ${savedWordPredicate(query)}
  `;
  return Math.ceil(Number(totalCount) / ENTRIES_PER_PAGE);
};

export const getFlashcardDeck = async (): Promise<WordDefinition[]> => {
  const profile = await getRequiredProfile();
  return sql<WordDefinition[]>`
    select w.word, meaning_rows.meanings
    from public.user_words_list uw
    join public.words w on w.id = uw.word_id
    cross join lateral (
      select jsonb_agg(${meaningJson()} order by wm.meaning_order) as meanings
      from public.word_meanings wm where wm.word_id = w.id
    ) meaning_rows
    where uw.user_id = ${profile.id} and meaning_rows.meanings is not null
    order by uw.added_at desc, uw.id desc
    limit 100
  `;
};

const unreadExists = (recipientId: string) => sql`exists (
  select 1 from public.notifications where recipient_id = ${recipientId} and read_at is null
)`;

export const hasUnreadNotifications = async (recipientId: string) => {
  const [row] = await sql<
    { unread: boolean }[]
  >`select ${unreadExists(recipientId)} as unread`;
  return row.unread;
};

const inboxSectionFilter = (recipientId: string, section: InboxSection) => sql`
  n.recipient_id = ${recipientId} and n.notification_type = 'follow_request'
  and ${section === 'pending' ? sql`n.payload ->> 'outcome' = 'pending'` : sql`n.payload ->> 'outcome' <> 'pending'`}
`;

const sectionQuery = (
  recipientId: string,
  section: InboxSection,
  limit: number
) => {
  const filter = inboxSectionFilter(recipientId, section);
  const occurredAt =
    section === 'pending'
      ? sql`n.created_at`
      : sql`coalesce(n.decided_at, n.created_at)`;
  // Limit the rows before joining profiles. The extra row tells us if more exist.
  const items = sql`(
    select coalesce(json_agg(json_build_object(
      'id', item.id, 'notificationType', item.notification_type, 'payload', item.payload,
      'actor', json_build_object('username', p.username, 'displayName', p.display_name),
      'occurredAt', item.occurred_at, 'isRead', item.read_at is not null
    ) order by item.occurred_at desc, item.id desc), '[]'::json)
    from (
      select n.id, n.notification_type, n.payload, n.actor_id, n.read_at,
        ${occurredAt} as occurred_at
      from public.notifications n
      where ${filter}
      order by occurred_at desc, n.id desc
      limit ${Math.min(limit + 1, MAX_INBOX_LIMIT)}
    ) item join public.profiles p on p.id = item.actor_id
  )`;

  return sql`json_build_object(
    'unread', exists (
      select 1 from public.notifications n where ${filter} and n.read_at is null
    ),
    'items', ${items}
  )`;
};

type SectionRows = Pick<InboxSectionData, 'items' | 'unread'>;

const formatSection = (
  { items, unread }: SectionRows,
  limit: number
): InboxSectionData => ({
  items: items.slice(0, limit),
  hasMore: items.length > limit,
  unread,
});

// Both sections, counts and the badge share one database snapshot.
export const getNotificationInbox = async (
  recipientId: string,
  limits: InboxLimits
): Promise<InboxResponse> => {
  const [row] = await sql<
    (Record<InboxSection, SectionRows> & {
      pendingCount: number;
      unread: boolean;
    })[]
  >`
    select ${unreadExists(recipientId)} as unread,
      (select count(*)::int from public.notifications n where ${inboxSectionFilter(recipientId, 'pending')}) as "pendingCount",
      ${sectionQuery(recipientId, 'pending', limits.pending)} as pending,
      ${sectionQuery(recipientId, 'notifications', limits.notifications)} as notifications
  `;
  return {
    unread: row.unread,
    inbox: {
      pendingCount: row.pendingCount,
      pending: formatSection(row.pending, limits.pending),
      notifications: formatSection(row.notifications, limits.notifications),
    },
  };
};
