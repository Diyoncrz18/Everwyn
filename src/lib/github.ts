/** "owner/name" from a GitHub link, clone URL or short name, else null. */
export function parseRepo(value: string) {
  const match =
    /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/|git@github\.com:)?([a-z0-9-]+)\/([a-z0-9._-]+?)(?:\.git)?(?:[/?#].*)?$/i.exec(
      value,
    );
  return match && `${match[1]}/${match[2]}`;
}
