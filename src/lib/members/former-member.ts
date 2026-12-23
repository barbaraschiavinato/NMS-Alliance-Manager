/** Stored and sent by the server in place of the name of a member who is gone or no longer approved. */
export const formerMemberName = "Former member";

/** Display name of a member: the placeholder above is translated, any other name is shown as it is. */
export function localizedMemberName(name: string, translate: (key: string) => string): string {
  return name === formerMemberName ? translate("members.former_member") : name;
}
