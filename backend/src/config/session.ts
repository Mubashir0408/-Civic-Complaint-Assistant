import MongoStore from "connect-mongo";
import session, { type CookieOptions } from "express-session";
import { env } from "./env.js";

const EIGHT_HOURS_IN_SECONDS = 8 * 60 * 60;

export const SESSION_COOKIE_NAME = "civicfix.sid";

export const sessionCookieOptions = {
  httpOnly: true, // page JavaScript cannot read the cookie
  secure: env.NODE_ENV === "production", // HTTPS only; localhost uses plain HTTP
  sameSite: "strict", // not sent with requests coming from other websites
  maxAge: EIGHT_HOURS_IN_SECONDS * 1000,
} satisfies CookieOptions;

/**
 * Session settings for the admin login. Attached to the admin routes only,
 * so citizens never receive a session cookie.
 *
 * Sessions are stored in MongoDB. The express-session default keeps them in memory,
 * which leaks memory and logs everyone out on restart.
 */
export function createSessionMiddleware() {
  return session({
    name: SESSION_COOKIE_NAME,
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // no cookie until someone logs in
    store: MongoStore.create({
      mongoUrl: env.MONGODB_URI,
      collectionName: "sessions",
      ttl: EIGHT_HOURS_IN_SECONDS,
    }),
    cookie: sessionCookieOptions,
  });
}
