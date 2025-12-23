from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from io import BytesIO

from ..database import get_db
from ..models.exhibit import Exhibit, ExhibitStatus
from ..services.excel_service import excel_service
from ..services.pdf_service import pdf_service

router = APIRouter(prefix="/api/export", tags=["export"])


@router.get("/excel")
async def export_excel(
    db: Session = Depends(get_db),
    status: Optional[str] = None,
    category: Optional[str] = None,
    country: Optional[str] = None,
    scored_only: bool = False,
    include_scores: bool = True
):
    """导出展品数据为Excel"""
    query = db.query(Exhibit)
    
    if status:
        query = query.filter(Exhibit.status == status)
    if category:
        query = query.filter(Exhibit.category == category)
    if country:
        query = query.filter(Exhibit.country == country)
    if scored_only:
        query = query.filter(Exhibit.ai_scores.isnot(None))
    
    exhibits = query.all()
    exhibit_dicts = [e.to_dict() for e in exhibits]
    
    excel_bytes = excel_service.export_to_excel(exhibit_dicts, include_scores=include_scores)
    
    return StreamingResponse(
        BytesIO(excel_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=exhibit_selection_results.xlsx"}
    )


@router.get("/pdf")
async def export_pdf(
    db: Session = Depends(get_db),
    status: Optional[str] = None,
    category: Optional[str] = None,
    report_type: str = Query("detail", description="报告类型: detail(详细) 或 summary(汇总)")
):
    """导出展品评选报告为PDF"""
    query = db.query(Exhibit)
    
    if status:
        query = query.filter(Exhibit.status == status)
    if category:
        query = query.filter(Exhibit.category == category)
    
    exhibits = query.all()
    exhibit_dicts = [e.to_dict() for e in exhibits]
    
    if report_type == "summary":
        pdf_bytes = pdf_service.generate_summary_report(exhibit_dicts)
    else:
        pdf_bytes = pdf_service.generate_report(exhibit_dicts)
    
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=exhibit_selection_report.pdf"}
    )


@router.get("/statistics")
async def get_statistics(db: Session = Depends(get_db)):
    """获取评选统计数据"""
    total = db.query(Exhibit).count()
    pending = db.query(Exhibit).filter(Exhibit.status == ExhibitStatus.PENDING).count()
    filtered = db.query(Exhibit).filter(Exhibit.status == ExhibitStatus.FILTERED).count()
    ai_scored = db.query(Exhibit).filter(Exhibit.status == ExhibitStatus.AI_SCORED).count()
    confirmed = db.query(Exhibit).filter(Exhibit.status == ExhibitStatus.CONFIRMED).count()
    rejected = db.query(Exhibit).filter(Exhibit.status == ExhibitStatus.REJECTED).count()
    
    has_negative = db.query(Exhibit).filter(Exhibit.has_negative_news == True).count()
    news_checked = db.query(Exhibit).filter(Exhibit.has_negative_news.isnot(None)).count()
    
    # 获取各类别统计
    categories = db.query(
        Exhibit.category,
        func.count(Exhibit.id)
    ).group_by(Exhibit.category).all()
    
    # 获取各国别统计
    countries = db.query(
        Exhibit.country,
        func.count(Exhibit.id)
    ).group_by(Exhibit.country).all()
    
    return {
        "success": True,
        "data": {
            "total": total,
            "by_status": {
                "pending": pending,
                "filtered": filtered,
                "ai_scored": ai_scored,
                "confirmed": confirmed,
                "rejected": rejected
            },
            "negative_news": {
                "total_checked": news_checked,
                "has_negative": has_negative
            },
            "by_category": {c[0] or "未分类": c[1] for c in categories},
            "by_country": {c[0] or "未知": c[1] for c in countries}
        }
    }

