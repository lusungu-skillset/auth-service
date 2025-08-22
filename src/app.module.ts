import { Module } from '@nestjs/common';
import { AuthController } from './app.controller';


@Module({
  imports: [],
  controllers: [AuthController],

})
export class AppModule {}
