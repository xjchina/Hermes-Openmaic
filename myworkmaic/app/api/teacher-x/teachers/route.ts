import { NextRequest } from 'next/server';
import { createLogger } from '@/lib/logger';
import { apiSuccess, apiError } from '@/lib/server/api-response';

const log = createLogger('Teacher-X Teachers');

// 模拟数据库存储（正式环境应替换为 Drizzle ORM 查询）
let teachersStore: Array<{
  id: string;
  name: string;
  subject?: string;
  apiBaseUrl: string;
  apiKey: string;
  defaultVersion?: string;
  status: string;
  createdAt: Date;
}> = [];

export async function GET() {
  log.info('获取教师 API 配置列表');
  return apiSuccess({ teachers: teachersStore });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, subject, apiBaseUrl, apiKey, defaultVersion } = body;

    if (!name || !apiBaseUrl || !apiKey) {
      return apiError('MISSING_REQUIRED_FIELD', 400, 'name、apiBaseUrl、apiKey 为必填项');
    }

    const newTeacher = {
      id: `teacher_${Date.now()}`,
      name,
      subject: subject || '',
      apiBaseUrl: apiBaseUrl.replace(/\/+$/, ''),
      apiKey,
      defaultVersion: defaultVersion || 'published',
      status: 'active',
      createdAt: new Date(),
    };

    teachersStore.push(newTeacher);
    log.info(`新增教师配置: ${newTeacher.id} (${name})`);

    return apiSuccess({ teacher: newTeacher });
  } catch (error) {
    log.error('创建教师配置失败', error);
    return apiError('INVALID_REQUEST', 400, '请求格式错误');
  }
}
