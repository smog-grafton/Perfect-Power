type RoleLike = { slug?: string; name?: string };

export function normalizeRoles(roles?: RoleLike[]): string[] {
  if (!roles) return [];
  return roles
    .map((role) => role.slug || role.name || '')
    .map((value) => value.trim().toLowerCase().replace(/\s+/g, '-'))
    .filter(Boolean);
}

export function hasAnyRole(userRoles: string[], requiredRoles?: string[]): boolean {
  if (!requiredRoles || requiredRoles.length === 0) return true;
  const normalizedRequired = requiredRoles.map((r) => r.toLowerCase());
  return normalizedRequired.some((role) => userRoles.includes(role));
}

export function hasAnyPermission(userPermissions: string[], requiredPermissions?: string[]): boolean {
  if (!requiredPermissions || requiredPermissions.length === 0) return true;
  return requiredPermissions.some((permission) => userPermissions.includes(permission));
}
