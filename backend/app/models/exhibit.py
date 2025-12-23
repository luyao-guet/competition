from sqlalchemy import Column, Integer, String, Text, Boolean, JSON, Enum as SQLEnum, DateTime
from sqlalchemy.sql import func
from ..database import Base
import enum


class ExhibitStatus(str, enum.Enum):
    """展品评选状态"""
    PENDING = "pending"           # 待评选
    FILTERED = "filtered"         # 已筛选
    AI_SCORED = "ai_scored"       # AI已评分
    CONFIRMED = "confirmed"       # 已确认
    REJECTED = "rejected"         # 已淘汰


class Exhibit(Base):
    """展品模型"""
    __tablename__ = "exhibits"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, comment="展品名称")
    exhibitor = Column(String(255), nullable=False, comment="展商")
    country = Column(String(100), comment="展商国别")
    category = Column(String(100), comment="展品类别")
    description = Column(Text, comment="展品介绍")
    image_url = Column(String(500), comment="展品图片URL")
    
    # 负面新闻相关
    has_negative_news = Column(Boolean, default=None, comment="是否有负面新闻")
    negative_news_detail = Column(Text, comment="负面新闻详情")
    news_checked_at = Column(DateTime, comment="新闻检测时间")
    
    # AI评分相关
    ai_scores = Column(JSON, comment="AI多维度评分")
    ai_reasoning = Column(Text, comment="AI评分理由")
    ai_scored_at = Column(DateTime, comment="AI评分时间")
    
    # 人工确认评分
    final_scores = Column(JSON, comment="最终确认评分")
    manual_notes = Column(Text, comment="人工备注")
    confirmed_at = Column(DateTime, comment="确认时间")
    
    # 状态
    status = Column(SQLEnum(ExhibitStatus), default=ExhibitStatus.PENDING, comment="评选状态")
    
    # 时间戳
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), comment="更新时间")
    
    def to_dict(self):
        """转换为字典"""
        return {
            "id": self.id,
            "name": self.name,
            "exhibitor": self.exhibitor,
            "country": self.country,
            "category": self.category,
            "description": self.description,
            "image_url": self.image_url,
            "has_negative_news": self.has_negative_news,
            "negative_news_detail": self.negative_news_detail,
            "news_checked_at": self.news_checked_at.isoformat() if self.news_checked_at else None,
            "ai_scores": self.ai_scores,
            "ai_reasoning": self.ai_reasoning,
            "ai_scored_at": self.ai_scored_at.isoformat() if self.ai_scored_at else None,
            "final_scores": self.final_scores,
            "manual_notes": self.manual_notes,
            "confirmed_at": self.confirmed_at.isoformat() if self.confirmed_at else None,
            "status": self.status.value if self.status else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

