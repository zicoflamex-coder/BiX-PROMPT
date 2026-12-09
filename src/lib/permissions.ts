/** Who may delete a comment: its author, the owner of the post it is on, or an admin. */
export function canDeleteComment(o: { commentUserId: string; postOwnerId?: string; viewerId?: string | null; isAdmin: boolean }): boolean {
  if (!o.viewerId) return false;
  return o.isAdmin || o.viewerId === o.commentUserId || (!!o.postOwnerId && o.viewerId === o.postOwnerId);
}

/** Number shown in the comments header: the exact list length while it is complete, otherwise the larger known total. */
export function commentTotal(listLength: number, limit: number, catalogCount?: number): number {
  return listLength < limit ? listLength : Math.max(listLength, catalogCount ?? 0);
}
