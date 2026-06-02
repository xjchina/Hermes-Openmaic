// ============================================================
// Teacher-X API 类型定义
// Hermes Agent 与 OpenMAIC 之间的数据协议
// ============================================================

// ---------- API 配置 ----------

export type AgentProvider = 'openmaic-llm' | 'teacher-x'

export interface TeacherXConfig {
  teacherId: string
  name: string
  subject?: string
  apiBaseUrl: string
  apiKey: string
  version?: string
  fallbackModel?: string
  enabled: boolean
}

export interface AgentConfig {
  id: string
  name: string
  role: string
  persona: string
  allowedActions: string[]
  provider?: AgentProvider
  teacherX?: {
    teacherId: string
    version?: string
    fallbackModel?: string
  }
}

// ---------- 课堂上下文 ----------

export interface SceneContext {
  id: string
  title: string
  contentSummary?: string
}

export interface StudentProfile {
  nickname: string
  level?: string
  grade?: string
  knownWeakness?: string[]
}

export interface TeacherContext {
  subject: string
  chapter?: string
  currentStage: 'opening' | 'lecture' | 'example' | 'qa' | 'discussion' | 'summary'
  currentScene?: SceneContext
  languageDirective?: string
  studentProfile?: StudentProfile
  whiteboardSummary?: string
  recentChatSummary?: string
}

// ---------- 聊天请求/响应 ----------

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface TeacherChatRequest {
  sessionId: string
  studentId?: string
  mode: 'classroom' | 'tutoring'
  stream: boolean
  teacherVersion?: string
  context: TeacherContext
  messages: ChatMessage[]
  outputContract?: OutputContract
}

export interface OutputContract {
  format: 'structured_array' | 'text'
  allowedActions: string[]
  maxTextLength?: number
}

export interface TeacherAction {
  type: 'spotlight' | 'laser' | 'wb_draw_text' | 'wb_draw_latex'
  params: Record<string, unknown>
}

export interface TeacherChatResponse {
  teacherId: string
  teacherVersion: string
  message: {
    role: 'teacher'
    content: string
  }
  actions: TeacherAction[]
  meta: {
    latencyMs: number
    tokenUsage: {
      input: number
      output: number
    }
    source: 'teacher-x'
  }
}

// ---------- 诊断 API ----------

export interface DiagnoseRequest {
  teacherId: string
  studentId: string
  subject: string
  examFiles: Array<{
    type: 'image' | 'pdf' | 'text'
    url?: string
    content?: string
  }>
  teacherRuleVersion?: string
}

export interface DiagnoseResult {
  weakPoints: string[]
  knowledgeMap: Record<string, {
    mastery: number
    evidence: string[]
  }>
  reportMarkdown: string
}

// ---------- 错误类型 ----------

export class TeacherXError extends Error {
  constructor(
    message: string,
    public code: TeacherXErrorCode,
    public statusCode?: number,
    public details?: unknown
  ) {
    super(message)
    this.name = 'TeacherXError'
  }
}

export type TeacherXErrorCode =
  | 'API_KEY_MISSING'
  | 'TEACHER_NOT_FOUND'
  | 'TEACHER_NOT_PUBLISHED'
  | 'QUOTA_EXCEEDED'
  | 'CONNECTION_FAILED'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'INTERNAL_ERROR'
