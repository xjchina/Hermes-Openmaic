# ============================================================
# Teacher-X API 集成测试脚本
# 测试 Hermes Agent API 是否正常工作
# ============================================================

[CmdletBinding()]
param(
    [string]$ApiBaseUrl = "http://localhost:8642/v1",
    [string]$ApiKey = "",
    [string]$Model = "deepseek-chat"
)

# 如果未提供 API Key，从 .env 读取
if (-not $ApiKey) {
    $envFile = Join-Path $PSScriptRoot "..\docker\data\.env"
    if (Test-Path $envFile) {
        $content = Get-Content $envFile
        foreach ($line in $content) {
            if ($line -match "^DEEPSEEK_API_KEY=(.+)" -or $line -match "^OPENAI_API_KEY=(.+)") {
                $ApiKey = $matches[1]
                break
            }
        }
    }
}

Write-Host "============================================" -ForegroundColor Cyan
Write-Host " Teacher-X API 集成测试" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 测试 1: 服务连通性
Write-Host "[测试 1/3] 服务连通性测试..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$ApiBaseUrl/models" -Method Get -TimeoutSec 10
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ Hermes API 服务运行正常" -ForegroundColor Green
        $models = $response.Content | ConvertFrom-Json
        Write-Host "   可用模型: $($models.data | ForEach-Object { $_.id } | Join-String -Separator ', ')" -ForegroundColor Gray
    }
} catch {
    Write-Host "❌ 无法连接 Hermes API: $_" -ForegroundColor Red
    Write-Host "   请确保 Hermes Agent 已启动: http://localhost:8642" -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# 测试 2: API Key 验证
if ($ApiKey) {
    Write-Host "[测试 2/3] API Key 验证..." -ForegroundColor Yellow
    try {
        $headers = @{
            "Authorization" = "Bearer $ApiKey"
            "Content-Type" = "application/json"
        }
        $body = @{
            model = $Model
            messages = @(@{
                role = "user"
                content = "你好，请回复'API连接测试通过'这句话"
            })
            max_tokens = 50
        } | ConvertTo-Json

        $response = Invoke-RestMethod -Uri "$ApiBaseUrl/chat/completions" -Method Post -Headers $headers -Body $body -TimeoutSec 30
        $reply = $response.choices[0].message.content
        Write-Host "✅ API Key 验证通过" -ForegroundColor Green
        Write-Host "   模型回复: $reply" -ForegroundColor Gray
    } catch {
        Write-Host "❌ API 调用失败: $_" -ForegroundColor Red
        Write-Host "   可能原因: API Key 错误 或 模型配置不正确" -ForegroundColor Yellow
    }
} else {
    Write-Host "[测试 2/3] 跳过（未配置 API Key）" -ForegroundColor Yellow
    Write-Host "   请先配置 API Key: docker\.env 文件中设置 DEEPSEEK_API_KEY" -ForegroundColor Gray
}
Write-Host ""

# 测试 3: 教师课堂对话模拟
Write-Host "[测试 3/3] 教师课堂对话 API 测试（模拟）..." -ForegroundColor Yellow
try {
    $headers = @{
        "Authorization" = "Bearer $ApiKey"
        "Content-Type" = "application/json"
    }
    $body = @{
        model = $Model
        messages = @(
            @{
                role = "system"
                content = "你是一位经验丰富的中学数学教师。请用通俗易懂的语言回答问题，善用生活中的比喻。"
            },
            @{
                role = "user"
                content = "老师，二次函数的开口方向怎么判断？"
            }
        )
        temperature = 0.4
        max_tokens = 500
    } | ConvertTo-Json -Depth 10

    $response = Invoke-RestMethod -Uri "$ApiBaseUrl/chat/completions" -Method Post -Headers $headers -Body $body -TimeoutSec 60
    $reply = $response.choices[0].message.content
    Write-Host "✅ 教师课堂对话测试通过" -ForegroundColor Green
    Write-Host ""
    Write-Host "--- 教师回复 ---" -ForegroundColor Cyan
    Write-Host $reply -ForegroundColor White
    Write-Host "----------------" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Token 使用: 输入 $($response.usage.prompt_tokens) / 输出 $($response.usage.completion_tokens)" -ForegroundColor Gray
} catch {
    Write-Host "❌ 对话测试失败: $_" -ForegroundColor Red
}
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " 测试完成" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
