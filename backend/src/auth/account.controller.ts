import { Body, Controller, HttpCode, Patch, Post, Res } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import type { Response } from 'express';
import {
  changeEmailSchema,
  changePasswordSchema,
  deleteAccountSchema,
  profileSchema,
  verifyEmailSchema,
  type ChangeEmailInput,
  type ChangePasswordInput,
  type DeleteAccountInput,
  type ProfileInput,
} from '@eventsphere/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators.js';
import { AccountService } from './account.service.js';
const strict = { default: { limit: 10, ttl: 60_000 } };
@Controller('account')
export class AccountController {
  constructor(private readonly account: AccountService) {}
  @Patch()
  profile(@CurrentUser() user: AuthUser, @Body({ schema: profileSchema }) body: ProfileInput) {
    return this.account.updateProfile(user, body);
  }
  @Throttle(strict)
  @HttpCode(200)
  @Post('password')
  password(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: ChangePasswordInput, @Res({ passthrough: true }) res: Response) {
    return this.account.changePassword(user, body, res);
  }
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(200)
  @Post('email')
  email(@CurrentUser() user: AuthUser, @Body({ schema: changeEmailSchema }) body: ChangeEmailInput) {
    return this.account.requestEmailChange(user, body);
  }
  @Public()
  @Throttle(strict)
  @HttpCode(200)
  @Post('email/confirm')
  confirmEmail(@Body({ schema: verifyEmailSchema }) body: { token: string }, @Res({ passthrough: true }) res: Response) {
    return this.account.confirmEmailChange(body.token, res);
  }
  @Throttle(strict)
  @HttpCode(204)
  @Post('delete')
  async remove(@CurrentUser() user: AuthUser, @Body({ schema: deleteAccountSchema }) body: DeleteAccountInput, @Res({ passthrough: true }) res: Response) {
    await this.account.deleteAccount(user, body, res);
  }
}
