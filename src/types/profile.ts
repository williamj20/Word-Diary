export interface Profile {
  id: string;
  displayName: string;
  username: string;
  isPublic: boolean;
}

export interface ProfilePageData extends Profile {
  followerCount: number;
  followingCount: number;
  viewerFollowStatus: 'pending' | 'accepted' | null;
}

export type ConnectionList = 'followers' | 'following';

export interface ProfileConnectionsPage {
  profiles: Pick<Profile, 'id' | 'displayName' | 'username'>[];
  nextCursor: string | null;
}

export type ProfileSearchResult =
  | { status: 'too-short' }
  | { status: 'invalid' }
  | {
      status: 'ready';
      profiles: Pick<Profile, 'displayName' | 'username'>[];
      hasMoreMatches: boolean;
    };
