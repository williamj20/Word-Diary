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

export const getProfileByUsername = async (
  username: string
): Promise<Profile | null> => {
  const [profile] = await sql<Profile[]>`
    select
      id,
      display_name as "displayName",
      username,
      profile_is_public as "isPublic"
    from public.profiles
    where username = ${username.toLowerCase()}
    limit 1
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
  profileId: string,
  list: ConnectionList,
  cursor?: ConnectionCursor
): Promise<ProfileConnectionsPage> => {
  const [ownerColumn, relatedColumn] =
    list === 'followers'
      ? [sql`f.followed_id`, sql`f.follower_id`]
      : [sql`f.follower_id`, sql`f.followed_id`];
  // Bind the JSON timestamp as text so PostgreSQL compares all six fractional digits.
  const beforeCursor = cursor
    ? sql`and (f.accepted_at, ${relatedColumn}) < (${cursor[0]}::text::timestamptz, ${cursor[1]}::uuid)`
    : sql``;
  const rows = await sql<
    (Pick<Profile, 'id' | 'displayName' | 'username'> & {
      cursor: ConnectionCursor;
    })[]
  >`
    select p.id, p.display_name as "displayName", p.username,
      json_build_array(f.accepted_at, ${relatedColumn}) as cursor
    from public.profile_follows f
    join public.profiles p on p.id = ${relatedColumn}
    where ${ownerColumn} = ${profileId}::uuid and f.status = 'accepted'
      ${beforeCursor}
    order by f.accepted_at desc, ${relatedColumn} desc
    limit ${CONNECTIONS_PER_PAGE + 1}
  `;
  return {
    profiles: rows
      .slice(0, CONNECTIONS_PER_PAGE)
      .map(({ id, displayName, username }) => ({
        id,
        displayName,
        username,
      })),
    nextCursor:
      rows.length > CONNECTIONS_PER_PAGE
        ? rows[CONNECTIONS_PER_PAGE - 1].cursor.join('~')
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

// Public diary ownership is independent of the authenticated viewer.
export const getUserWordsByQuery = async (
  ownerId: string,
  query: string,
  page: number
): Promise<UserWordListEntry[]> => {
  const [data] = await sql<{ items: UserWordListEntry[] }[]>`
    with page_words as (
      select uw.id, uw.word_id, uw.added_at, w.word
      from public.user_words_list uw
      join public.words w on w.id = uw.word_id
      where uw.user_id = ${ownerId} and ${savedWordPredicate(query)}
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
  const [{ totalCount }] = await sql<{ totalCount: string }[]>`
    select count(*) as "totalCount"
    from public.user_words_list uw
    join public.words w on w.id = uw.word_id
    where uw.user_id = ${ownerId} and ${savedWordPredicate(query)}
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
