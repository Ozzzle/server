import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

// 값의 범위 검사는 UsersService.validate에서 한다
export class UpdateProfileDto {
  @ApiPropertyOptional({ enum: ['TOURIST', 'LOCAL'], example: 'TOURIST' })
  @IsOptional()
  @IsString()
  type?: 'TOURIST' | 'LOCAL';

  @ApiPropertyOptional({ enum: ['SHORT', 'LONG'], nullable: true })
  @IsOptional()
  @IsString()
  stayType?: 'SHORT' | 'LONG' | null;

  @ApiPropertyOptional({ example: '하진' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 18 })
  @IsOptional()
  @IsInt()
  age?: number;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  photoUrl?: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Hello!' })
  @IsOptional()
  @IsString()
  bio?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'GET /regions의 도시 id',
  })
  @IsOptional()
  @IsInt()
  regionId?: number | null;
}
