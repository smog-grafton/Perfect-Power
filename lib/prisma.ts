const msg =
  'Data access is via Laravel API. Use the Laravel API client instead of Prisma.';
const stub = new Proxy({} as Record<string, unknown>, {
  get() {
    throw new Error(msg);
  },
});
export const prisma = stub;
export default prisma;
