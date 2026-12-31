import { Module } from '@nestjs/common';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminController } from './admin.controller.js';

@Module({ controllers: [AdminController, AdminUsersController] })
export class AdminModule {}
