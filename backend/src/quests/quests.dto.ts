import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export const CATEGORIES = ['Nature', 'Festival', 'Food', 'Culture'];
export const STATES = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'NT', 'ACT'];

export class ListQuestsDto {
  @ApiPropertyOptional({ example: 2026, description: 'month와 함께 사용' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @ApiPropertyOptional({ description: '도시 ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  regionId?: number;

  @ApiPropertyOptional({ enum: STATES })
  @IsOptional()
  @IsIn(STATES)
  state?: string;

  @ApiPropertyOptional({ enum: ['SEASON', 'LOCAL', 'TOURIST'] })
  @IsOptional()
  @IsIn(['SEASON', 'LOCAL', 'TOURIST'])
  type?: 'SEASON' | 'LOCAL' | 'TOURIST';

  @ApiPropertyOptional({ description: '제목·장소·태그 검색' })
  @IsOptional()
  @IsString()
  q?: string;
}

export class MonthDto {
  @ApiPropertyOptional({ example: 2026, description: 'month와 함께 사용' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

export class CreateQuestDto {
  @ApiProperty({ example: 'Bondi sunrise walk' })
  @IsString()
  @Length(2, 40)
  title: string;

  @ApiProperty({ example: 'Let’s watch the sunrise together at Bondi.' })
  @IsString()
  @Length(10, 1000)
  description: string;

  @ApiProperty({ example: 'Sydney', description: 'GET /regions의 도시 이름' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Bondi Beach' })
  @IsString()
  @Length(1, 100)
  place: string;

  @ApiProperty({ example: -33.8908 })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 151.2743 })
  @IsLongitude()
  lng: number;

  @ApiPropertyOptional({ example: 500, description: '500 ~ 10000 (m)' })
  @IsOptional()
  @IsInt()
  @Min(500)
  @Max(10000)
  radiusM?: number;

  @ApiProperty({ example: '2026-12-23' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsDateString()
  endDate: string;

  @ApiProperty({ example: 3, description: '모집 인원 (작성자 제외)' })
  @IsInt()
  @Min(1)
  @Max(10)
  capacity: number;

  @ApiProperty({ enum: CATEGORIES })
  @IsIn(CATEGORIES)
  category: string;

  @ApiProperty({ example: 1, description: '1 Easy, 2 Moderate, 3 Challenge' })
  @IsInt()
  @Min(1)
  @Max(3)
  difficulty: number;

  @ApiPropertyOptional({ example: ['sunrise', 'beach'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ example: ['https://picsum.photos/600'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsString({ each: true })
  photoUrls: string[];
}

// 바꿀 항목만 보낸다
export class UpdateQuestDto extends PartialType(CreateQuestDto, {
  skipNullProperties: false,
}) {}
