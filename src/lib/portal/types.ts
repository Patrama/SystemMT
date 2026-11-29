export type PortalUser = {
  id: string;
  name: string;
  bypass: boolean;
  loginStatus: boolean;
  team: string;
};

export type TaskRecord = Record<string, unknown>;

export type StoredSession = {
  user: PortalUser;
  token: string;
  timestamp: number;
};

export type Coords = {
  latitude: number;
  longitude: number;
};

export type Notice = {
  title: string;
  body: string;
};
