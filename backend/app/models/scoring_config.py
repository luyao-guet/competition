from sqlalchemy import Column, Integer, String, Text, Float, Boolean, JSON, DateTime
from sqlalchemy.sql import func
from ..database import Base


class ScoringConfig(Base):
    """评分配置模型"""
    __tablename__ = "scoring_configs"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, comment="配置名称")
    dimensions = Column(JSON, nullable=False, comment="评分维度配置")
    prompt_template = Column(Text, comment="AI评分提示词模板")
    is_active = Column(Boolean, default=True, comment="是否激活")
    
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "dimensions": self.dimensions,
            "prompt_template": self.prompt_template,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

