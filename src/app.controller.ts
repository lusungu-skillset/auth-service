import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Controller()
export class AuthController {
  private userClient: ClientProxy;

  constructor() {
    this.userClient = ClientProxyFactory.create({
      transport: Transport.REDIS,
      options: { host: 'redis', port: 6379 },
    });
  }

  @MessagePattern('AUTH_LOGIN')
  async login(
    @Payload() data: { userEmail: string; userPassword: string },
  ) {
    try {
      // 1. Fetch user from User Service
      const user: any = await this.userClient
        .send('USER_FIND_BY_EMAIL', { userEmail: data.userEmail })
        .toPromise();

      if (!user || !user.data) {
        return { success: false, message: 'User not found' };
      }

      // 2. Validate password
      const isMatch = await bcrypt.compare(
        data.userPassword,
        user.data.userPassword,
      );

      if (!isMatch) {
        return { success: false, message: 'Invalid credentials' };
      }

      // 3. Generate JWT
      const token = jwt.sign(
        {
          id: user.data.id,
          username: user.data.username,
          userEmail: user.data.userEmail,
        },
        process.env.JWT_SECRET || 'supersecret', // should come from .env
        { expiresIn: '1h' },
      );

      // 4. Return success
      return {
        success: true,
        token,
        user: {
          id: user.data.id,
          username: user.data.username,
          userEmail: user.data.userEmail,
          gender: user.data.gender,
        },
      };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}
