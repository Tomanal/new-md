---
name: email-notifier
description: SMTP邮件通知工具 - 发送里程碑完成、任务状态等邮件通知
category: Utilities
tags: [email, notification, smtp, milestone]
---

# Email Notifier - 邮件通知工具

## 概述

Email Notifier提供SMTP邮件发送功能，用于在协作开发过程中通知用户重要事件，如里程碑完成、任务分配、开发完成等。

## 使用场景

- ✅ 里程碑完成通知
- ✅ 所有任务完成通知
- ✅ 开发失败或异常通知
- ✅ 任务分配通知
- ✅ 代码审查请求通知

## 前置条件

```bash
# 1. 配置SMTP服务器
# 编辑配置文件: ~/.development/email-config.json

{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "your-email@gmail.com",
  "smtp_password": "your-app-password",
  "from_email": "your-email@gmail.com",
  "to_email": "recipient@example.com",
  "use_tls": true
}

# 2. Gmail用户需要生成应用专用密码
# https://myaccount.google.com/apppasswords
```

## 调用方式

### 从Python调用

```python
from email_notifier import send_email

# 发送简单通知
send_email(
    subject="里程碑1已完成",
    body="规则库管理功能的里程碑1已完成"
)

# 发送带附件的通知
send_email(
    subject="协作开发完成报告",
    body="所有任务已完成，详见附件报告",
    attachments=[
        "docs/collaborative/collab-006/reports/final-report.md"
    ]
)

# 发送HTML邮件
send_email(
    subject="开发进度更新",
    body="<h1>进度更新</h1><p>当前进度：80%</p>",
    is_html=True
)
```

### 从Bash调用

```bash
# 发送简单通知
email-notify \
  --subject "里程碑1已完成" \
  --body "规则库管理功能的里程碑1已完成"

# 发送带附件的通知
email-notify \
  --subject "协作开发完成报告" \
  --body-file docs/report.md \
  --attachment docs/collaborative/collab-006/reports/final-report.md

# 使用模板
email-notify \
  --template milestone-complete \
  --vars milestone_name="里程碑1" feature_name="规则库管理"
```

## 核心功能

### 1. SMTP连接管理

```python
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import json
import os

class EmailNotifier:
    def __init__(self, config_path=None):
        """
        初始化邮件通知器

        Args:
            config_path: 配置文件路径，默认为 ~/.development/email-config.json
        """

        if config_path is None:
            config_path = os.path.expanduser("~/.development/email-config.json")

        self.config = self.load_config(config_path)

    def load_config(self, config_path):
        """加载配置文件"""

        if not os.path.exists(config_path):
            raise FileNotFoundError(
                f"配置文件不存在: {config_path}\n"
                f"请创建配置文件，参考README.md"
            )

        with open(config_path, 'r', encoding='utf-8') as f:
            config = json.load(f)

        # 验证必需字段
        required_fields = ["smtp_host", "smtp_port", "smtp_user", "smtp_password", "from_email", "to_email"]

        for field in required_fields:
            if field not in config:
                raise ValueError(f"配置缺少必需字段: {field}")

        return config

    def create_smtp_connection(self):
        """创建SMTP连接"""

        try:
            # 创建SMTP连接
            if self.config.get("use_tls", True):
                # 使用TLS（端口587）
                server = smtplib.SMTP(self.config["smtp_host"], self.config["smtp_port"])
                server.starttls()
            else:
                # 使用SSL（端口465）
                server = smtplib.SMTP_SSL(self.config["smtp_host"], self.config["smtp_port"])

            # 登录
            server.login(self.config["smtp_user"], self.config["smtp_password"])

            return server

        except Exception as e:
            raise ConnectionError(f"SMTP连接失败: {e}")
```

### 2. 发送邮件

```python
def send_email(self, subject, body, attachments=None, is_html=False, to_email=None):
    """
    发送邮件

    Args:
        subject: 邮件主题
        body: 邮件正文
        attachments: 附件列表（文件路径）
        is_html: 是否为HTML格式
        to_email: 收件人（覆盖配置中的默认收件人）

    Returns:
        bool: 是否发送成功
    """

    try:
        # 创建邮件对象
        msg = MIMEMultipart()
        msg['From'] = self.config["from_email"]
        msg['To'] = to_email or self.config["to_email"]
        msg['Subject'] = subject

        # 添加正文
        if is_html:
            msg.attach(MIMEText(body, 'html', 'utf-8'))
        else:
            msg.attach(MIMEText(body, 'plain', 'utf-8'))

        # 添加附件
        if attachments:
            for file_path in attachments:
                if os.path.exists(file_path):
                    self._attach_file(msg, file_path)
                else:
                    print(f"⚠️  附件不存在: {file_path}")

        # 发送邮件
        server = self.create_smtp_connection()
        server.send_message(msg)
        server.quit()

        print(f"✅ 邮件已发送: {subject}")
        return True

    except Exception as e:
        print(f"❌ 邮件发送失败: {e}")
        return False


def _attach_file(self, msg, file_path):
    """添加附件到邮件"""

    # 读取文件
    with open(file_path, 'rb') as f:
        file_data = f.read()

    # 创建附件
    part = MIMEBase('application', 'octet-stream')
    part.set_payload(file_data)
    encoders.encode_base64(part)

    # 设置附件文件名
    filename = os.path.basename(file_path)
    part.add_header('Content-Disposition', f'attachment; filename={filename}')

    # 添加到邮件
    msg.attach(part)
```

### 3. 邮件模板

```python
# 邮件模板
EMAIL_TEMPLATES = {
    "milestone-complete": """
主题: [{project_name}] {milestone_name} 已完成

您好，

项目：{project_name}
里程碑：{milestone_name}

状态：✅ 已完成
完成时间：{completed_at}
耗时：{duration}

完成任务：
{completed_tasks}

测试结果：
{test_results}

下一步：
{next_steps}

详细报告：{report_path}

---
此邮件由协作开发系统自动发送
""",

    "all-tasks-complete": """
主题: [{project_name}] 所有任务完成

您好，

项目：{project_name}

状态：✅ 所有任务完成
完成时间：{completed_at}
总耗时：{total_duration}

完成里程碑：
{milestones}

总任务数：{total_tasks}
总代码变更：{code_stats}

最终报告：{final_report_path}

---
此邮件由协作开发系统自动发送
""",

    "task-failed": """
主题: [{project_name}] ⚠️ 任务失败需要处理

您好，

项目：{project_name}
里程碑：{milestone_name}

状态：❌ 任务失败
失败时间：{failed_at}

失败任务：
{failed_tasks}

失败原因：
{failure_reasons}

建议措施：
{recommended_actions}

---
此邮件由协作开发系统自动发送
请及时处理
"""
}


def send_from_template(self, template_name, variables, attachments=None):
    """
    使用模板发送邮件

    Args:
        template_name: 模板名称
        variables: 模板变量字典
        attachments: 附件列表

    Returns:
        bool: 是否发送成功
    """

    if template_name not in EMAIL_TEMPLATES:
        raise ValueError(f"未知模板: {template_name}")

    template = EMAIL_TEMPLATES[template_name]

    # 分离主题和正文
    lines = template.strip().split('\n')
    subject_line = lines[0].replace("主题: ", "")
    body_lines = lines[2:]  # 跳过主题行和空行

    # 替换变量
    subject = subject_line.format(**variables)
    body = '\n'.join(body_lines).format(**variables)

    # 发送邮件
    return self.send_email(subject, body, attachments)
```

### 4. 便捷函数

```python
def send_milestone_notification(milestone, project_name, report_path):
    """发送里程碑完成通知"""

    notifier = EmailNotifier()

    variables = {
        "project_name": project_name,
        "milestone_name": milestone['name'],
        "completed_at": milestone['completed_at'],
        "duration": milestone['duration'],
        "completed_tasks": format_completed_tasks(milestone['tasks']),
        "test_results": format_test_results(milestone['test_results']),
        "next_steps": milestone.get('next_steps', '（无）'),
        "report_path": report_path
    }

    return notifier.send_from_template(
        "milestone-complete",
        variables,
        attachments=[report_path]
    )


def send_completion_notification(project_name, milestones, final_report_path):
    """发送所有任务完成通知"""

    notifier = EmailNotifier()

    variables = {
        "project_name": project_name,
        "completed_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "total_duration": calculate_total_duration(milestones),
        "milestones": format_milestones_list(milestones),
        "total_tasks": sum(len(m['tasks']) for m in milestones),
        "code_stats": get_code_stats(),
        "final_report_path": final_report_path
    }

    return notifier.send_from_template(
        "all-tasks-complete",
        variables,
        attachments=[final_report_path]
    )


def send_failure_notification(milestone, project_name, failed_tasks, failure_analysis):
    """发送任务失败通知"""

    notifier = EmailNotifier()

    variables = {
        "project_name": project_name,
        "milestone_name": milestone['name'],
        "failed_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "failed_tasks": format_failed_tasks(failed_tasks),
        "failure_reasons": format_failure_reasons(failure_analysis),
        "recommended_actions": get_recommended_actions(failure_analysis)
    }

    return notifier.send_from_template(
        "task-failed",
        variables
    )
```

## 核心脚本

### `scripts/smtp_notify.py`

```python
#!/usr/bin/env python3
"""
SMTP邮件通知脚本
"""

import argparse
import sys
import os

def main():
    parser = argparse.ArgumentParser(description="SMTP邮件通知")
    parser.add_argument("--subject", required=True, help="邮件主题")
    parser.add_argument("--body", help="邮件正文")
    parser.add_argument("--body-file", help="邮件正文文件")
    parser.add_argument("--attachment", action="append", help="附件（可多次指定）")
    parser.add_argument("--html", action="store_true", help="HTML格式")
    parser.add_argument("--to", help="收件人（覆盖配置）")
    parser.add_argument("--template", help="模板名称")
    parser.add_argument("--vars", help="模板变量（JSON格式）")
    parser.add_argument("--config", help="配置文件路径")

    args = parser.parse_args()

    # 初始化
    notifier = EmailNotifier(config_path=args.config)

    # 使用模板
    if args.template:
        if not args.vars:
            print("❌ 使用模板时必须提供 --vars")
            sys.exit(1)

        import json
        variables = json.loads(args.vars)

        success = notifier.send_from_template(
            args.template,
            variables,
            attachments=args.attachment
        )
    else:
        # 获取正文
        if args.body_file:
            with open(args.body_file, 'r', encoding='utf-8') as f:
                body = f.read()
        elif args.body:
            body = args.body
        else:
            print("❌ 必须提供 --body 或 --body-file")
            sys.exit(1)

        # 发送邮件
        success = notifier.send_email(
            subject=args.subject,
            body=body,
            attachments=args.attachment,
            is_html=args.html,
            to_email=args.to
        )

    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
```

## 配置示例

### Gmail配置

```json
{
  "smtp_host": "smtp.gmail.com",
  "smtp_port": 587,
  "smtp_user": "your-email@gmail.com",
  "smtp_password": "your-app-password",
  "from_email": "your-email@gmail.com",
  "to_email": "recipient@example.com",
  "use_tls": true
}
```

### Outlook配置

```json
{
  "smtp_host": "smtp.office365.com",
  "smtp_port": 587,
  "smtp_user": "your-email@outlook.com",
  "smtp_password": "your-password",
  "from_email": "your-email@outlook.com",
  "to_email": "recipient@example.com",
  "use_tls": true
}
```

### 企业邮箱配置

```json
{
  "smtp_host": "smtp.company.com",
  "smtp_port": 25,
  "smtp_user": "your-username",
  "smtp_password": "your-password",
  "from_email": "sender@company.com",
  "to_email": "recipient@company.com",
  "use_tls": false
}
```

## 安全注意事项

1. **不要提交配置文件到Git**: 将 `~/.development/email-config.json` 添加到 `.gitignore`
2. **使用应用专用密码**: Gmail等服务需要生成应用专用密码
3. **保护配置文件权限**: `chmod 600 ~/.development/email-config.json`
4. **使用环境变量**: 可以通过环境变量覆盖配置

```bash
export SMTP_HOST="smtp.gmail.com"
export SMTP_PORT=587
export SMTP_USER="your-email@gmail.com"
export SMTP_PASSWORD="your-app-password"
```

---

**版本**: 1.0.0
**最后更新**: 2026-01-21
**维护者**: Development Team
