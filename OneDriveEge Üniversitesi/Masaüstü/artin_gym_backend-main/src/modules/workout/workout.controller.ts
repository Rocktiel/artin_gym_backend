import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { WorkoutService } from './workout.service';
import { ApiOperation } from '@nestjs/swagger';
import { BaseResponse } from 'src/base/response/base.response';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { WorkoutPeriod } from 'src/common/enums/WorkoutPeriod.enum';
import { CreateMemberWorkoutDto } from './dto/request/create-member-workout.dto';

@Controller('workout')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkoutController {
  constructor(private readonly workoutService: WorkoutService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Tüm egzersiz kategorilerini listeler' })
  async getCategories() {
    const categories = await this.workoutService.getCategories();
    return new BaseResponse(categories, true, 'Kategoriler getirildi.');
  }

  @Get('exercises/:categoryId')
  @ApiOperation({ summary: 'Kategoriye ait egzersizleri listeler' })
  async getExercises(@Param('categoryId') categoryId: number) {
    const exercises =
      await this.workoutService.getExercisesByCategory(categoryId);
    return new BaseResponse(exercises, true, 'Egzersizler getirildi.');
  }

  @Post('assign')
  @Roles(UserTypes.TRAINER)
  @ApiOperation({ summary: 'Üyeye yeni egzersiz atar' })
  async assignWorkout(@Body() dto: CreateMemberWorkoutDto) {
    const result = await this.workoutService.addExerciseToMember(dto);
    return new BaseResponse(result, true, 'Egzersiz başarıyla atandı.');
  }

  @Get('member-plan/:memberId')
  @ApiOperation({ summary: 'Üyenin haftalık veya aylık programını listeler' })
  async getMemberPlan(
    @Param('memberId') memberId: number,
    @Query('period') period: WorkoutPeriod,
  ) {
    const plan = await this.workoutService.getMemberWorkouts(memberId, period);
    return new BaseResponse(plan, true, 'Üye programı listelendi.');
  }
}
