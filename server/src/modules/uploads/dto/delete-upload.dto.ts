import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';

export class DeleteUploadDto {
  @ApiProperty({ example: 'users/9f1c.../1723890000-ab12cd34.webp' })
  @IsString()
  @MaxLength(255)
  // Restricted to the shape the storage provider generates, so a traversal
  // attempt is rejected by validation before it reaches the filesystem.
  @Matches(/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/, {
    message: 'publicId must be a plain storage path',
  })
  publicId: string;
}
