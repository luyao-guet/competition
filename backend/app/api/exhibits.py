from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List
from datetime import datetime

from ..database import get_db
from ..models.exhibit import Exhibit, ExhibitStatus
from ..services.excel_service import excel_service
from ..services.deepseek_service import deepseek_service
from pydantic import BaseModel

router = APIRouter(prefix="/api/exhibits", tags=["exhibits"])


class ExhibitCreate(BaseModel):
    name: str
    exhibitor: str = ""
    country: str = ""
    category: str = ""
    description: str = ""
    image_url: str = ""


class ExhibitUpdate(BaseModel):
    name: Optional[str] = None
    exhibitor: Optional[str] = None
    country: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    has_negative_news: Optional[bool] = None
    negative_news_detail: Optional[str] = None
    final_scores: Optional[dict] = None
    manual_notes: Optional[str] = None
    status: Optional[str] = None


class BatchImportRequest(BaseModel):
    exhibits: List[ExhibitCreate]


@router.post("/upload")
async def upload_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """上传Excel文件并解析"""
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="请上传Excel文件(.xlsx或.xls)")
    
    contents = await file.read()
    result = excel_service.parse_excel_bytes(contents)
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result.get("error", "解析失败"))
    
    return {
        "success": True,
        "message": f"成功解析 {result['total']} 条展品数据",
        "data": result
    }


@router.post("/import")
async def import_exhibits(
    request: BatchImportRequest,
    db: Session = Depends(get_db)
):
    """批量导入展品数据到数据库"""
    imported = 0
    errors = []
    
    for idx, exhibit_data in enumerate(request.exhibits):
        try:
            exhibit = Exhibit(
                name=exhibit_data.name,
                exhibitor=exhibit_data.exhibitor,
                country=exhibit_data.country,
                category=exhibit_data.category,
                description=exhibit_data.description,
                image_url=exhibit_data.image_url,
                status=ExhibitStatus.PENDING
            )
            db.add(exhibit)
            imported += 1
        except Exception as e:
            errors.append({"index": idx, "error": str(e)})
    
    db.commit()
    
    return {
        "success": True,
        "imported": imported,
        "errors": errors
    }


@router.get("")
async def get_exhibits(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    country: Optional[str] = None,
    keyword: Optional[str] = None,
    status: Optional[str] = None,
    has_negative_news: Optional[bool] = None,
    scored_only: Optional[bool] = None,
):
    """获取展品列表（支持筛选和分页）"""
    query = db.query(Exhibit)
    
    # 应用筛选条件
    if category:
        query = query.filter(Exhibit.category == category)
    
    if country:
        query = query.filter(Exhibit.country == country)
    
    if keyword:
        query = query.filter(
            or_(
                Exhibit.name.contains(keyword),
                Exhibit.exhibitor.contains(keyword),
                Exhibit.description.contains(keyword)
            )
        )
    
    if status:
        query = query.filter(Exhibit.status == status)
    
    if has_negative_news is not None:
        query = query.filter(Exhibit.has_negative_news == has_negative_news)
    
    if scored_only:
        query = query.filter(Exhibit.ai_scores.isnot(None))
    
    # 获取总数
    total = query.count()
    
    # 分页
    offset = (page - 1) * page_size
    exhibits = query.offset(offset).limit(page_size).all()
    
    return {
        "success": True,
        "data": [e.to_dict() for e in exhibits],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }


@router.get("/filters")
async def get_filter_options(db: Session = Depends(get_db)):
    """获取可用的筛选选项"""
    categories = db.query(Exhibit.category).distinct().filter(Exhibit.category.isnot(None)).all()
    countries = db.query(Exhibit.country).distinct().filter(Exhibit.country.isnot(None)).all()
    
    return {
        "categories": [c[0] for c in categories if c[0]],
        "countries": [c[0] for c in countries if c[0]],
        "statuses": [s.value for s in ExhibitStatus]
    }


@router.get("/{exhibit_id}")
async def get_exhibit(exhibit_id: int, db: Session = Depends(get_db)):
    """获取单个展品详情"""
    exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
    if not exhibit:
        raise HTTPException(status_code=404, detail="展品不存在")
    
    return {"success": True, "data": exhibit.to_dict()}


@router.put("/{exhibit_id}")
async def update_exhibit(
    exhibit_id: int,
    update_data: ExhibitUpdate,
    db: Session = Depends(get_db)
):
    """更新展品信息"""
    exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
    if not exhibit:
        raise HTTPException(status_code=404, detail="展品不存在")
    
    update_dict = update_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if key == "status" and value:
            value = ExhibitStatus(value)
        setattr(exhibit, key, value)
    
    if "final_scores" in update_dict:
        exhibit.confirmed_at = datetime.now()
        exhibit.status = ExhibitStatus.CONFIRMED
    
    db.commit()
    db.refresh(exhibit)
    
    return {"success": True, "data": exhibit.to_dict()}


@router.delete("/{exhibit_id}")
async def delete_exhibit(exhibit_id: int, db: Session = Depends(get_db)):
    """删除展品"""
    exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
    if not exhibit:
        raise HTTPException(status_code=404, detail="展品不存在")
    
    db.delete(exhibit)
    db.commit()
    
    return {"success": True, "message": "删除成功"}


@router.post("/check-news")
async def check_negative_news(
    exhibit_ids: List[int],
    db: Session = Depends(get_db)
):
    """批量检测负面新闻"""
    results = []
    
    for exhibit_id in exhibit_ids:
        exhibit = db.query(Exhibit).filter(Exhibit.id == exhibit_id).first()
        if not exhibit:
            results.append({"id": exhibit_id, "error": "展品不存在"})
            continue
        
        # 调用DeepSeek API检测负面新闻
        news_result = await deepseek_service.check_negative_news(
            exhibit.exhibitor,
            exhibit.name
        )
        
        # 更新展品信息
        exhibit.has_negative_news = news_result.get("has_negative_news", False)
        exhibit.negative_news_detail = news_result.get("details", "") or news_result.get("news_summary", "")
        exhibit.news_checked_at = datetime.now()
        
        if exhibit.status == ExhibitStatus.PENDING:
            exhibit.status = ExhibitStatus.FILTERED
        
        results.append({
            "id": exhibit_id,
            "name": exhibit.name,
            "result": news_result
        })
    
    db.commit()
    
    return {"success": True, "results": results}


@router.delete("")
async def clear_all_exhibits(db: Session = Depends(get_db)):
    """清空所有展品数据"""
    db.query(Exhibit).delete()
    db.commit()
    return {"success": True, "message": "已清空所有展品数据"}

