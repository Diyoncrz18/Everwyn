export { cn } from "cn"

/** Ids in addresses and forms are checked before they reach the database. */
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
