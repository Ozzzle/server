import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// 사진은 서버 디스크에 저장하지 않고 Firebase Storage에 앱이 직접 올린다.
// 필요: .env의 FIREBASE_STORAGE_BUCKET (예: my-project.firebasestorage.app)
@Injectable()
export class UploadsService {
  async sign(userId: number, contentType: keyof typeof EXT) {
    const name = process.env.FIREBASE_STORAGE_BUCKET;
    if (!name) {
      throw new ServiceUnavailableException('사진 저장소가 설정되지 않았어요');
    }
    const token = randomUUID();
    const path = `photos/${userId}/${randomUUID()}.${EXT[contentType]}`;
    const [uploadUrl] = await getStorage()
      .bucket(name)
      .file(path)
      .getSignedUrl({
        version: 'v4',
        action: 'write',
        expires: Date.now() + 10 * 60_000,
        contentType,
        extensionHeaders: {
          'x-goog-meta-firebaseStorageDownloadTokens': token,
        },
      });
    return {
      uploadUrl,
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
        'x-goog-meta-firebaseStorageDownloadTokens': token,
      },
      photoUrl: `https://firebasestorage.googleapis.com/v0/b/${name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`,
    };
  }
}
