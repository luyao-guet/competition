from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel

from ..database import get_db
from ..models.exhibit import Exhibit, ExhibitStatus
from ..models.scoring_config import ScoringConfig
from ..services.deepseek_service import deepseek_service
from ..config import DEFAULT_SCORING_DIMENSIONS

router = APIRouter(prefix="/api/scoring", tags=["scoring"])


class DimensionConfig(BaseModel):
    name: str
    weight: float
    description: str = ""


class ScoringConfigCreate(BaseModel):
    name: str
    dimensions: List[DimensionConfig]
    prompt_template: Optional[str] = None


class ScoringConfigUpdate(BaseModel):
    name: Optional[str] = None
    dimensions: Optional[List[DimensionConfig]] = None
    prompt_template: Optional[str] = None
    is_active: Optional[bool] = None


class AIScoreRequest(BaseModel):
    exhibit_ids: List[int]
    config_id: Optional[int] = None
    use_vision: bool = False
    custom_prompt: Optional[str] = None


class ConfirmScoreRequest(BaseModel):
    scores: dict
    notes: Optional[str] = None


@router.get("/config")
async def get_scoring_configs(db: Session = Depends(get_db)):
    """获取所有评分配置"""
    configs = db.query(ScoringConfig).all()
    
    # 如果没有配置，返回默认配置
    if not configs:
        return {
            "success": True,
            "data": [{
                "id": 0,
                "name": "默认配置",
                "dimensions": DEFAULT_SCORING_DIMENSIONS,
                "prompt_template": None,
                "is_active": True
            }]
        }
    
    return {"success": True, "data": [c.to_dict() for c in configs]}


@router.get("/config/active")
async def get_active_config(db: Session = Depends(get_db)):
    """获取当前激活的评分配置"""
    config = db.query(ScoringConfig).filter(ScoringConfig.is_active == True).first()
    
    if not config:
        return {
            "success": True,
            "data": {
                "id": 0,
                "name": "默认配置",
                "dimensions": DEFAULT_SCORING_DIMENSIONS,
                "prompt_template": None,
                "is_active": True
            }
        }
    
    return {"success": True, "data": config.to_dict()}


@router.post("/config")
async def create_scoring_config(
    config: ScoringConfigCreate,
    db: Session = Depends(get_db)
):
    """创建评分配置"""
    # 验证权重总和为1
    total_weight = sum(d.weight for d in config.dimensions)
    if abs(total_weight - 1.0) > 0.01:
        raise HTTPException(status_code=400, detail=f"评分维度权重总和必须为1，当前为{total_weight}")
    
    new_config = ScoringConfig(
        name=config.name,
        dimensions=[d.model_dump() for d in config.dimensions],
        prompt_template=config.prompt_template,
        is_active=True
    )
    
    # 将其他配置设为非激活
    db.query(ScoringConfig).update({ScoringConfig.is_active: False})
    
    db.add(new_config)
    db.commit()
    db.refresh(new_config)
    
    return {"success": True, "data": new_config.to_dict()}


@router.put("/config/{config_id}")
async def update_scoring_config(
    config_id: int,
    update_data: ScoringConfigUpdate,
    db: Session = Depends(get_db)
):
    """更新评分配置"""
    config = db.query(ScoringConfig).filter(ScoringConfig.id == config_id).first()
    if not config:
        raise HTTPException(status_code=404, detail="配置不存在")
    
    update_dict = update_data.model_dump(exclude_unset=True)
    
    if "dimensions" in update_dict:
        total_weight = sum(d["weight"] for d in update_dict["dimensions"])
        if abs(total_weight - 1.0) > 0.01:
            raise HTTPException(status_code=400, detail=f"评分维度权重总和必须为1，当前为{total_weight}")
        update_dict["dimensions"] = [d for d in update_dict["dimensions"]]
    
    if update_dict.get("is_active"):
        db.query(ScoringConfig).filter(ScoringConfig.id != config_id).update({ScoringConfig.is_active: False})
    
    for key, value in update_dict.items():
        setattr(config, key, value)
    
    db.commit()
    db.refresh(config)
    
    return {"success": True, "data": config.to_dict()}


@router.post("/ai-score")
async def ai_score_exhibits(
    request: AIScoreRequest,
    db: Session = Depends(get_db)
):
    """AI评分展品"""
    # 获取评分配置
    if request.config_id:
        config = db.query(ScoringConfig).filter(ScoringConfig.id == request.config_id).first()
        if not config:
            raise HTTPException(status_code=404, detail="评分配置不存在")
        dimensions = config.dimensions
        prompt_template = config.prompt_template
    else:
        config = db.query(ScoringConfig).filter(ScoringConfig.is_active == True).first()
        if config:
            dimensions = config.dimensions
            prompt_template = config.prompt_template
        else:
            dimensions = DEFAULT_SCORING_DIMENSIONS
            prompt_template = None
    
    results = []
    
    for exhibit_id in request.exhibit_ids:
        exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
        if not exhibit:
            results.append({"id": exhibit_id, "error": "展品不存在"})
            continue
        
        exhibit_data = exhibit.to_dict()
        
        # 根据是否使用视觉模型选择评分方法
        if request.use_vision and exhibit.image_url:
            score_result = await deepseek_service.score_exhibit_with_image(
                exhibit_data,
                dimensions,
                request.custom_prompt or prompt_template
            )
        else:
            score_result = await deepseek_service.score_exhibit(
                exhibit_data,
                dimensions,
                request.custom_prompt or prompt_template
            )
        
        if score_result.get("error"):
            results.append({
                "id": exhibit_id,
                "name": exhibit.name,
                "error": score_result.get("message", "评分失败")
            })
            continue
        
        # 更新展品评分
        exhibit.ai_scores = score_result
        exhibit.ai_reasoning = score_result.get("reasoning", "")
        exhibit.ai_scored_at = datetime.now()
        exhibit.status = ExhibitStatus.AI_SCORED
        
        results.append({
            "id": exhibit_id,
            "name": exhibit.name,
            "scores": score_result
        })
    
    db.commit()
    
    return {"success": True, "results": results}


@router.post("/{exhibit_id}/confirm")
async def confirm_score(
    exhibit_id: int,
    request: ConfirmScoreRequest,
    db: Session = Depends(get_db)
):
    """确认/修改展品评分"""
    exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
    if not exhibit:
        raise HTTPException(status_code=404, detail="展品不存在")
    
    exhibit.final_scores = request.scores
    exhibit.manual_notes = request.notes
    exhibit.confirmed_at = datetime.now()
    exhibit.status = ExhibitStatus.CONFIRMED
    
    db.commit()
    db.refresh(exhibit)
    
    return {"success": True, "data": exhibit.to_dict()}


@router.post("/{exhibit_id}/reject")
async def reject_exhibit(
    exhibit_id: int,
    reason: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """淘汰展品"""
    exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
    if not exhibit:
        raise HTTPException(status_code=404, detail="展品不存在")
    
    exhibit.status = ExhibitStatus.REJECTED
    if reason:
        exhibit.manual_notes = reason
    
    db.commit()
    
    return {"success": True, "message": "展品已淘汰"}

