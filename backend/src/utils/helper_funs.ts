import { Prisma } from '../../generated/prisma/client.js';


type User = Prisma.UserGetPayload<null>;

export const sanitizeUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  platformRole: user.platformRole,
  isVerified: user.isVerified,
});


export const generateEmailToken = () => {
  return Math.floor(100000 + Math.random() * 900000).toString()
}