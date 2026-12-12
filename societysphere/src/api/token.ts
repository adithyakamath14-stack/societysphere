/** The sign-in token for the Express backend. Kept in localStorage so a page reload keeps you signed in. */
const KEY = "societysphere.token";

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export const setToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the session just lasts until the tab closes */
  }
};
