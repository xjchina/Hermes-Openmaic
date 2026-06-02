-- ============================================================
-- Teacher-X 教师 API 管理 - 数据库表结构
-- 适用于 OpenMAIC 后台管理
-- ============================================================

-- 1. 教师 API 配置表
-- 存储每个教师的外部 API 连接信息
CREATE TABLE IF NOT EXISTS teacher_x_teachers (
  id            VARCHAR(36) PRIMARY KEY,
  name          VARCHAR(80)  NOT NULL COMMENT '教师名称，如"张老师"',
  subject       VARCHAR(32)  NULL  COMMENT '教学科目，如"数学"',
  api_base_url  VARCHAR(500) NOT NULL COMMENT 'Hermes API 地址，如 http://localhost:8642/v1',
  api_key       TEXT         NOT NULL COMMENT 'API Key（建议加密存储）',
  default_version VARCHAR(64) NULL COMMENT '默认版本，如"published"',
  status        VARCHAR(20)  NOT NULL DEFAULT 'active' COMMENT '状态: active/inactive',
  created_by    VARCHAR(64)  NOT NULL COMMENT '创建者用户 ID',
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 2. 课堂绑定表
-- 将教师 API 与 OpenMAIC 课堂关联
CREATE TABLE IF NOT EXISTS teacher_x_classroom_bindings (
  id            VARCHAR(36) PRIMARY KEY,
  classroom_id  VARCHAR(64) NOT NULL COMMENT 'OpenMAIC 课堂 ID',
  teacher_x_id  VARCHAR(36) NOT NULL COMMENT '教师配置 ID',
  agent_id      VARCHAR(64) NOT NULL DEFAULT 'default-1' COMMENT '智能体角色 ID',
  version       VARCHAR(64) NULL  COMMENT '使用的 API 版本',
  created_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (teacher_x_id) REFERENCES teacher_x_teachers(id) ON DELETE CASCADE,
  UNIQUE KEY uk_classroom_teacher (classroom_id, agent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- 3. 调用日志表
-- 记录所有教师 API 调用情况，用于排错和统计
CREATE TABLE IF NOT EXISTS teacher_x_call_logs (
  id              VARCHAR(36) PRIMARY KEY,
  teacher_x_id    VARCHAR(36)  NOT NULL COMMENT '教师配置 ID',
  user_id         VARCHAR(36)  NULL  COMMENT '调用用户 ID',
  classroom_id    VARCHAR(64)  NULL  COMMENT '课堂 ID',
  session_id      VARCHAR(64)  NULL  COMMENT '会话 ID',
  request_scene   VARCHAR(64)  NULL  COMMENT '请求场景',
  status          VARCHAR(20)  NOT NULL COMMENT '状态: success/failed/timeout',
  latency_ms      INT          NULL  COMMENT '响应延迟（毫秒）',
  input_tokens    INT          NULL  COMMENT '输入 token 数',
  output_tokens   INT          NULL  COMMENT '输出 token 数',
  error_message   TEXT         NULL  COMMENT '错误信息',
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_teacher (teacher_x_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================================
-- 初始化示例数据
-- ============================================================

-- 添加示例教师配置（请替换为实际值）
-- INSERT INTO teacher_x_teachers (id, name, subject, api_base_url, api_key, created_by)
-- VALUES (
--   UUID(),
--   '张老师',
--   '数学',
--   'http://localhost:8642/v1',
--   'sk-your-hermes-api-key',
--   'admin'
-- );
