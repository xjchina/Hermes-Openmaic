import { NextRequest } from 'next/server';
import { createLogger } from '@/lib/logger';
import { apiSuccess, apiError } from '@/lib/server/api-response';

const log = createLogger('Teacher-X Teacher Detail');

// 引用 teachers 列表路由中的模拟存储（正式环境替换为 DB 查询）
const teachersStore: Array<{
  id: string;
  name: string;
  subject?: string;
  apiBaseUrl: string;
  apiKey: string;
  defaultVersion?: string;
  status: string;
  createdAt: Date;
}> = [];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const teacher = teachersStore.find(t => t.id === id);

  if (!teacher) {
    return apiError('MISSING_REQUIRED_FIELD', 404, `教师配置 ${id} 不存在`);
  }

  log.info(`获取教师配置: ${id}`);
  return apiSuccess({ teacher });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const index = teachersStore.findIndex(t => t.id === id);

  if (index === -1) {
    return apiError('MISSING_REQUIRED_FIELD', 404, `教师配置 ${id} 不存在`);
  }

  teachersStore.splice(index, 1);
  log.info(`删除教师配置: ${id}`);

  return apiSuccess({ message: '删除成功' });
}
