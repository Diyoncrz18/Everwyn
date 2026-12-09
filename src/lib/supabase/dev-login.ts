const { NODE_ENV, DEV_LOGIN_EMAIL, DEV_LOGIN_PASSWORD } = process.env;

/** Account that skips the login page. Never active in a production build. */
export const devLogin =
  NODE_ENV === "development" && DEV_LOGIN_EMAIL && DEV_LOGIN_PASSWORD
    ? { email: DEV_LOGIN_EMAIL, password: DEV_LOGIN_PASSWORD }
    : null;
