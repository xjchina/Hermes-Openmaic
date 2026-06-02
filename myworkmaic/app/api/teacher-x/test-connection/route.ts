import { NextRequest } from 'next/server';
import { createLogger } from '@/lib/logger';
import { apiSuccess, apiError } from '@/lib/server/api-response';
import { TeacherXClient } from '@/lib/server/teacher-x/client';

const log = createLogger('Teacher-X Test Connection');

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { apiBaseUrl, apiKey } = body;

    if (!apiBaseUrl || !apiKey) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'apiBaseUrl 和 apiKey 为必填项');
    }

    const client = new TeacherXClient({
      teacherId: 'test',
      name: '测试连接',
      apiBaseUrl,
      apiKey,
      enabled: true,
    });

    const result = await client.testConnection();

    if (result.success) {
      log.info(`Teacher-X 连接测试成功: ${apiBaseUrl}`);
      return apiSuccess({
        connected: true,
        message: result.message,
        latencyMs: result.latencyMs,
      });
    } else {
      log.warn(`Teacher-X 连接测试失败: ${result.message}`);
      return apiSuccess({
        connected: false,
        message: result.message,
        latencyMs: result.latencyMs,
      });
    }
  } catch (error) {
    log.error('连接测试异常', error);
    return apiError('INTERNAL_ERROR', 500, '连接测试过程中发生异常');
  }
}
