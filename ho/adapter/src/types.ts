// ============================================================
// Teacher-X API 类型定义
// Hermes Agent 与 OpenMAIC 之间的数据协议
// ============================================================

// ---------- API 配置 ----------

/** 教师 API 提供者类型 */
export type AgentProvider = 'openmaic-llm' | 'teacher-x';

/** 教师 API 配置 */
export interface TeacherXConfig {
  /** 教师唯一标识 */
  teacherId: string;
  /** 教师名称 */
  name: string;
  /** 教学科目 */
  subject?: string;
  /** Hermes API Base URL */
  apiBaseUrl: string;
  /** API Key */
  apiKey: string;
  /** API 版本 */
  version?: string;
  /** 失败时的兜底模型 */
  fallbackModel?: string;
  /** 是否启用 */
  enabled: boolean;
}

/** Agent 扩展配置 */
export interface AgentConfig {
  id: string;
  name: string;
  role: string;
  persona: string;
  allowedActions: string[];
  provider?: AgentProvider;
  teacherX?: {
    teacherId: string;
    version?: string;
    fallbackModel?: string;
  };
}

// ---------- 课堂上下文 ----------

/** 课堂场景信息 */
export interface SceneContext {
  id: string;
  title: string;
  contentSummary?: string;
}

/** 学生画像 */
export interface StudentProfile {
  nickname: string;
  level?: string;
  grade?: string;
  knownWeakness?: string[];
}

/** 教师 API 调用上下文 */
export interface TeacherContext {
  /** 课程标题 */
  subject: string;
  /** 章节 */
  chapter?: string;
  /** 当前课堂阶段 */
  currentStage: 'opening' | 'lecture' | 'example' | 'qa' | 'discussion' | 'summary';
  /** 当前场景 */
  currentScene?: SceneContext;
  /** 语言约束 */
  languageDirective?: string;
  /** 学生画像 */
  studentProfile?: StudentProfile;
  /** 白板状态摘要 */
  whiteboardSummary?: string;
  /** 最近对话摘要 */
  recentChatSummary?: string;
}

// ---------- 聊天请求/响应 ----------

/** 聊天消息 */
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

/** 教师课堂对话请求 */
export interface TeacherChatRequest {
  sessionId: string;
  studentId?: string;
  mode: 'classroom' | 'tutoring';
  stream: boolean;
  teacherVersion?: string;
  context: TeacherContext;
  messages: ChatMessage[];
  outputContract?: OutputContract;
}

/** 输出约束 */
export interface OutputContract {
  format: 'structured_array' | 'text';
  allowedActions: string[];
  maxTextLength?: number;
}

/** 教师回复中的动作（用于课堂互动） */
export interface TeacherAction {
  type: 'spotlight' | 'laser' | 'wb_draw_text' | 'wb_draw_latex';
  params: Record<string, unknown>;
}

/** 教师课堂对话响应 */
export interface TeacherChatResponse {
  teacherId: string;
  teacherVersion: string;
  message: {
    role: 'teacher';
    content: string;
  };
  actions: TeacherAction[];
  meta: {
    latencyMs: number;
    tokenUsage: {
      input: number;
      output: number;
    };
    source: 'teacher-x';
  };
}

// ---------- 诊断 API ----------

/** 诊断请求 */
export interface DiagnoseRequest {
  teacherId: string;
  studentId: string;
  subject: string;
  examFiles: Array<{
    type: 'image' | 'pdf' | 'text';
    url?: string;
    content?: string;
  }>;
  teacherRuleVersion?: string;
}

/** 诊断结果 */
export interface DiagnoseResult {
  weakPoints: string[];
  knowledgeMap: Record<string, {
    mastery: number;
    evidence: string[];
  }>;
  reportMarkdown: string;
}

// ---------- 错误类型 ----------

/** 教师 API 错误 */
export class TeacherXError extends Error {
  constructor(
    message: string,
    public code: TeacherXErrorCode,
    public statusCode?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'TeacherXError';
  }
}

/** 错误码枚举 */
export type TeacherXErrorCode =
  | 'API_KEY_MISSING'
  | 'TEACHER_NOT_FOUND'
  | 'TEACHER_NOT_PUBLISHED'
  | 'QUOTA_EXCEEDED'
  | 'CONNECTION_FAILED'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'INTERNAL_ERROR';
