import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class VerifyDto {
  @ApiProperty({ example: 'https://picsum.photos/600' })
  @IsString()
  @Length(1, 2000)
  photoUrl: string;

  @ApiProperty({ example: -31.9522, description: '지금 내 위치' })
  @IsLatitude()
  lat: number;

  @ApiProperty({ example: 115.8591 })
  @IsLongitude()
  lng: number;

  @ApiPropertyOptional({ example: 'So pretty!', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  note?: string;

  @ApiPropertyOptional({ example: '2026-12-22', description: '사진 촬영일' })
  @IsOptional()
  @IsDateString()
  takenAt?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsNumber()
  cropX?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsNumber()
  cropY?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  cropScale?: number;
}

export class JoinRequestDto {
  @ApiPropertyOptional({ example: '2026-12-23', description: '희망 일정' })
  @IsOptional()
  @IsDateString()
  wishDate?: string;

  @ApiPropertyOptional({ example: 'Can I join you?', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  message?: string;
}

export class UploadDto {
  @ApiProperty({ enum: ['image/jpeg', 'image/png', 'image/webp'] })
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export class AnswerRequestDto {
  @ApiProperty({ enum: ['ACCEPTED', 'REJECTED'] })
  @IsIn(['ACCEPTED', 'REJECTED'])
  status: 'ACCEPTED' | 'REJECTED';
}

export class SendMessageDto {
  @ApiProperty({ example: 'Hi everyone!' })
  @IsString()
  @Length(1, 1000)
  content: string;
}

export class HomeDto {
  @ApiPropertyOptional({ example: 2026 })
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

export const TABS = ['season', 'applied', 'hosted', 'liked'] as const;

export class MyQuestsDto {
  @ApiProperty({ enum: TABS })
  @IsIn(TABS)
  tab: (typeof TABS)[number];
}
