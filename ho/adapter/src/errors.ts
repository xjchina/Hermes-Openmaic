// ============================================================
// Teacher-X 错误类型与处理
// ============================================================

import { TeacherXError, TeacherXErrorCode } from './types.js';

/** 错误码 → 用户可读的中文提示 */
const ERROR_MESSAGES: Record<TeacherXErrorCode, string> = {
  API_KEY_MISSING: 'API Key 未配置或无效，请检查 Hermes 的 API Key 设置',
  TEACHER_NOT_FOUND: '教师配置不存在，请确认已在后台添加教师 API 配置',
  TEACHER_NOT_PUBLISHED: '教师 API 尚未发布，请先在 Hermes 中发布智能体',
  QUOTA_EXCEEDED: 'API 调用配额已超过限制，请联系管理员',
  CONNECTION_FAILED: '无法连接到 Hermes 服务，请确认 Hermes Agent 正在运行',
  TIMEOUT: 'Hermes API 响应超时，请检查网络或模型响应速度',
  INVALID_RESPONSE: 'Hermes API 返回了无效响应，请联系技术支持',
  INTERNAL_ERROR: '系统内部错误，请查看日志获取详细信息',
};

/** 获取用户可读的错误提示 */
export function getErrorMessage(code: TeacherXErrorCode): string {
  return ERROR_MESSAGES[code] || '未知错误';
}

/** 根据 HTTP 状态码判断错误类型 */
export function parseError(statusCode: number, body?: unknown): TeacherXError {
  switch (statusCode) {
    case 401:
    case 403:
      return new TeacherXError('API Key 无效或未授权', 'API_KEY_MISSING', statusCode, body);
    case 404:
      return new TeacherXError('请求的资源不存在', 'TEACHER_NOT_FOUND', statusCode, body);
    case 429:
      return new TeacherXError('请求频率过高', 'QUOTA_EXCEEDED', statusCode, body);
    case 503:
      return new TeacherXError('服务暂时不可用', 'CONNECTION_FAILED', statusCode, body);
    default:
      if (statusCode >= 500) {
        return new TeacherXError('服务器内部错误', 'INTERNAL_ERROR', statusCode, body);
      }
      return new TeacherXError('请求失败', 'INTERNAL_ERROR', statusCode, body);
  }
}

/** 对 TeacherXError 进行安全包装，不泄露敏感信息 */
export function sanitizeError(error: unknown): { message: string; code: string } {
  if (error instanceof TeacherXError) {
    return {
      message: getErrorMessage(error.code),
      code: error.code,
    };
  }
  return {
    message: '系统内部错误，请稍后重试',
    code: 'INTERNAL_ERROR',
  };
}
