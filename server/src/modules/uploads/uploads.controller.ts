import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { DeleteUploadDto } from './dto/delete-upload.dto';
import { UploadsService, type UploadedFile as File } from './uploads.service';

/**
 * Generic media endpoints, for cases where an asset is uploaded before the
 * record that will own it exists — an avatar, or a complaint attachment.
 *
 * Listing photography does not come through here. Those images belong to a
 * product and are uploaded against it (`/seller/products/...`) so ownership,
 * plan allowance and cleanup are enforced in one place.
 */
@ApiTags('Uploads')
@ApiBearerAuth()
@Controller({ path: 'uploads', version: '1' })
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post('image')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @UploadedFile() file: File | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file) {
      throw new BadRequestException('No file was provided under "file"');
    }

    return {
      message: 'Image uploaded',
      data: await this.uploads.uploadImage(file, `users/${user.id}`),
    };
  }

  @Post('images')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('files'))
  async uploadImages(
    @UploadedFiles() files: File[] | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!files?.length) {
      throw new BadRequestException('No files were provided under "files"');
    }

    return {
      message: `${files.length} image(s) uploaded`,
      data: await this.uploads.uploadImages(files, `users/${user.id}`),
    };
  }

  /**
   * Takes the id in the body rather than the path because a `publicId`
   * contains slashes (`users/<id>/<file>.webp`), which a path parameter would
   * split apart.
   */
  @Delete()
  async remove(
    @Body() dto: DeleteUploadDto,
    @CurrentUser('id') userId: string,
  ) {
    await this.uploads.removeOwned(userId, dto.publicId);

    return { message: 'Asset removed', data: null };
  }
}
