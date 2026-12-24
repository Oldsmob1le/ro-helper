import { SignInError, type Accounts } from './types';

/**
 * Local-only offline accounts adapter: replaces Supabase Discord/Telegram sign-in.
 * Access to the interface is guarded by PinGate instead.
 */
export function createLocalAccounts(): Accounts {
  return {
    current: async () => null,
    signIn: async () => {
      throw new SignInError('unsupported', 'Вход отключён — используется локальный PIN-код.');
    },
    linkTelegram: async () => {
      throw new SignInError('unsupported', 'Привязка Telegram отключена.');
    },
    cancelSignIn: () => {},
    signOut: async () => {},
    settings: {
      pull: async () => [],
      push: async () => {},
    },
    sendUsage: async () => {},
    sendArticleCounts: async () => {},
    popularArticles: async () => [],
    roles: {
      publish: async () => {},
      mine: async () => ({ roles: [], admin: false, request: null }),
      requestLeader: async () => {},
      faction: {
        members: async () => [],
        setDeputy: async () => {},
      },
      memos: {
        list: async () => [],
        post: async () => {
          throw new Error('Памятки отключены в локальной сборке.');
        },
        remove: async () => {},
      },
      admin: {
        requests: async () => [],
        decide: async () => {},
        search: async () => [],
        grant: async () => {},
        revoke: async () => {},
      },
    },
    aiToken: async () => null,
  };
}
