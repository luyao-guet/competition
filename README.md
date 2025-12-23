# 博览会展品评选系统

一个用于博览会展品评选的前后端系统，支持Excel导入、多维度筛选、AI智能评分和结果导出。

## 功能特性

### 📥 数据导入
- 支持Excel文件（.xlsx/.xls）上传
- 自动识别列名映射
- 数据预览和批量导入

### 🔍 客观筛选
- 按类别、国别、关键词筛选
- 负面新闻检测（DeepSeek联网搜索）
- 批量操作支持

### 🤖 AI智能评分
- 多维度评分（创新性、实用性、市场潜力、外观设计等）
- 支持LLM（文本）和VLM（视觉）评分模式
- 自定义评分提示词
- 批量AI评分

### ✅ 人工确认
- 查看AI评分详情和理由
- 修改/确认最终评分
- 添加人工备注
- 淘汰展品

### 📊 数据统计
- 评选进度统计
- 类别/国别分布
- 负面新闻统计

### 📤 结果导出
- 导出为Excel（完整数据）
- 导出为PDF（详细报告/汇总表格）

## 技术栈

### 后端
- **框架**: FastAPI
- **数据库**: SQLite (开发) / PostgreSQL (生产)
- **AI**: DeepSeek API
- **Excel处理**: openpyxl
- **PDF生成**: reportlab

### 前端
- **框架**: Next.js 15
- **样式**: Tailwind CSS
- **图标**: Lucide React
- **文件上传**: react-dropzone

## 快速开始

### 1. 启动后端

```bash
cd backend

# 创建虚拟环境
python3 -m venv venv
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 启动服务
uvicorn app.main:app --reload --port 8000
```

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 3. 一键启动

```bash
chmod +x start.sh
./start.sh
```

## 访问地址

- 前端界面: http://localhost:3000
- 后端API: http://localhost:8000
- API文档: http://localhost:8000/docs

## Excel格式要求

| 列名 | 说明 | 必填 |
|------|------|------|
| 展品名称 | 展品名称 | ✅ |
| 展商 | 展商/企业名称 | - |
| 展商国别 | 国家/地区 | - |
| 展品类别 | 分类标签 | - |
| 展品介绍 | 详细描述 | - |
| 展品图片 | 图片URL链接 | - |

## 评分维度配置

默认评分维度：
- 创新性 (25%): 展品的创新程度和技术突破
- 实用性 (25%): 展品的实际应用价值和市场需求
- 市场潜力 (25%): 展品的商业化前景和市场空间
- 外观设计 (25%): 展品的外观美观度和设计感

可在"评分配置"中自定义维度和权重。

## DeepSeek API配置

默认API Key已配置在 `backend/app/config.py`，可通过环境变量覆盖：

```bash
export DEEPSEEK_API_KEY="your-api-key"
```

## 目录结构

```
展品评选/
├── backend/
│   ├── app/
│   │   ├── api/           # API路由
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务服务
│   │   ├── config.py      # 配置
│   │   ├── database.py    # 数据库
│   │   └── main.py        # 入口
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/           # 页面
│   │   ├── components/    # 组件
│   │   ├── lib/           # 工具函数
│   │   └── types/         # 类型定义
│   └── package.json
├── start.sh               # 启动脚本
└── README.md
```

## License

MIT

