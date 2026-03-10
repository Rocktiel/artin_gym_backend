import { AnnouncementEntity } from './announcement.entity';
import { EntryEntity } from './entry.entity';
import { ExerciseEntity } from './exercise.entity';
import { MemberWorkoutPlanEntity } from './member-workout-plans.entity';
import { MemberEntity } from './member.entity';
import { MembershipEntity } from './membership.entity';
import { PackageEntity } from './package.entity';
import { PhysicalDataHistoryEntity } from './physical-data-history.entity';
import { QrToken } from './qr-token.entity';
import { TenantEntity } from './tenant.entity';
import { TrainerEntity } from './trainer.entity';
import { UserEntity } from './user.entity';
import { VerificationCode } from './verification-code.entity';
import { WorkoutCategoryEntity } from './workout-categories.entity';

const entities = [
  UserEntity,
  TenantEntity,
  MemberEntity,
  MembershipEntity,
  QrToken,
  EntryEntity,
  PackageEntity,
  VerificationCode,
  TrainerEntity,
  PhysicalDataHistoryEntity,
  MemberWorkoutPlanEntity,
  ExerciseEntity,
  WorkoutCategoryEntity,
  AnnouncementEntity,
];
export {
  UserEntity,
  TenantEntity,
  MemberEntity,
  MembershipEntity,
  QrToken,
  EntryEntity,
  PackageEntity,
  VerificationCode,
  TrainerEntity,
  PhysicalDataHistoryEntity,
  MemberWorkoutPlanEntity,
  ExerciseEntity,
  WorkoutCategoryEntity,
  AnnouncementEntity,
};
export default entities;
