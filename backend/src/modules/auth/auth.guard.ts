import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { verifyAccessToken } from "./auth.utils";
import { AuthenticatedUser } from "./auth.types";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthenticatedUser;
    }>();

    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing bearer token.");
    }

    const secret = this.configService.get<string>("AUTH_SECRET");

    if (!secret) {
      throw new UnauthorizedException("Auth secret is not configured.");
    }

    try {
      request.user = verifyAccessToken(authHeader.slice(7), secret);
      return true;
    } catch {
      throw new UnauthorizedException("Invalid access token.");
    }
  }
}
