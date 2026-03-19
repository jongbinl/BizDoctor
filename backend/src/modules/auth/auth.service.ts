import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "src/prisma/prisma.service";
import { LoginDto, SignupDto } from "./auth.dto";
import { AuthenticatedUser } from "./auth.types";
import { hashPassword, signAccessToken, verifyPassword } from "./auth.utils";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async signup(body: SignupDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: body.email },
    });

    if (existing) {
      throw new ConflictException("Email is already registered.");
    }

    const user = await this.prisma.user.create({
      data: {
        email: body.email,
        passwordHash: hashPassword(body.password),
        fullName: body.fullName,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      message: "User created.",
      user,
      accessToken: this.issueToken({ userId: user.id, email: user.email }),
    };
  }

  async login(body: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: body.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    const isLegacyPlaintext = !user.passwordHash.includes(":");
    const isValidPassword = isLegacyPlaintext
      ? user.passwordHash === body.password
      : verifyPassword(body.password, user.passwordHash);

    if (!isValidPassword) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (isLegacyPlaintext) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: hashPassword(body.password),
        },
      });
    }

    return {
      message: "Login successful.",
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
      accessToken: this.issueToken({ userId: user.id, email: user.email }),
    };
  }

  async me(authUser: AuthenticatedUser) {
    const user = await this.prisma.user.findUnique({
      where: { id: authUser.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException("User not found.");
    }

    return user;
  }

  private issueToken(user: AuthenticatedUser) {
    const secret = this.configService.get<string>("AUTH_SECRET");

    if (!secret) {
      throw new UnauthorizedException("Auth secret is not configured.");
    }

    return signAccessToken(user, secret);
  }
}
