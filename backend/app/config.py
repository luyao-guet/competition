import os
from dotenv import load_dotenv

load_dotenv()

# 数据库配置
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./exhibit_selection.db")

# DeepSeek API配置
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "sk-0a40b15e9c584fe9811e61db5fa1036d")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")

# 文件上传配置
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# CORS配置
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
]

# 默认评分维度
DEFAULT_SCORING_DIMENSIONS = [
    {"name": "创新性", "weight": 0.25, "description": "展品的创新程度和技术突破"},
    {"name": "实用性", "weight": 0.25, "description": "展品的实际应用价值和市场需求"},
    {"name": "市场潜力", "weight": 0.25, "description": "展品的商业化前景和市场空间"},
    {"name": "外观设计", "weight": 0.25, "description": "展品的外观美观度和设计感"},
]

