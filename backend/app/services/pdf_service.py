from io import BytesIO
from typing import List, Dict, Any
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os


class PDFService:
    """PDF报告生成服务"""
    
    def __init__(self):
        # 尝试注册中文字体
        self._register_chinese_font()
    
    def _register_chinese_font(self):
        """注册中文字体"""
        # 尝试多个可能的字体路径
        font_paths = [
            "/System/Library/Fonts/PingFang.ttc",
            "/System/Library/Fonts/STHeiti Light.ttc",
            "/Library/Fonts/Arial Unicode.ttf",
            "C:/Windows/Fonts/simhei.ttf",
            "C:/Windows/Fonts/simsun.ttc",
        ]
        
        for font_path in font_paths:
            if os.path.exists(font_path):
                try:
                    pdfmetrics.registerFont(TTFont('ChineseFont', font_path))
                    self.chinese_font = 'ChineseFont'
                    return
                except Exception:
                    continue
        
        # 如果没有找到中文字体，使用默认字体
        self.chinese_font = 'Helvetica'
    
    def generate_report(self, exhibits: List[Dict[str, Any]], title: str = "展品评选报告") -> bytes:
        """生成PDF评选报告"""
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=20*mm,
            leftMargin=20*mm,
            topMargin=20*mm,
            bottomMargin=20*mm
        )
        
        # 创建样式
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontName=self.chinese_font,
            fontSize=24,
            alignment=1,  # 居中
            spaceAfter=30
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontName=self.chinese_font,
            fontSize=14,
            spaceBefore=20,
            spaceAfter=10
        )
        
        normal_style = ParagraphStyle(
            'CustomNormal',
            parent=styles['Normal'],
            fontName=self.chinese_font,
            fontSize=10,
            leading=14
        )
        
        # 构建文档内容
        story = []
        
        # 标题
        story.append(Paragraph(title, title_style))
        story.append(Spacer(1, 20))
        
        # 统计信息
        total = len(exhibits)
        confirmed = sum(1 for e in exhibits if e.get('status') == 'confirmed')
        ai_scored = sum(1 for e in exhibits if e.get('ai_scores'))
        has_negative = sum(1 for e in exhibits if e.get('has_negative_news'))
        
        summary_data = [
            ["统计项目", "数量"],
            ["展品总数", str(total)],
            ["AI已评分", str(ai_scored)],
            ["已确认评分", str(confirmed)],
            ["存在负面新闻", str(has_negative)],
        ]
        
        summary_table = Table(summary_data, colWidths=[100, 80])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, -1), self.chinese_font),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('FONTSIZE', (0, 1), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#E8E8E8')),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ]))
        
        story.append(Paragraph("评选概况", heading_style))
        story.append(summary_table)
        story.append(Spacer(1, 30))
        
        # 展品详情
        story.append(Paragraph("展品评分详情", heading_style))
        
        for idx, exhibit in enumerate(exhibits, start=1):
            # 展品标题
            story.append(Paragraph(
                f"{idx}. {exhibit.get('name', '未知展品')}",
                ParagraphStyle(
                    'ExhibitTitle',
                    parent=styles['Heading3'],
                    fontName=self.chinese_font,
                    fontSize=12,
                    spaceBefore=15,
                    spaceAfter=5
                )
            ))
            
            # 基本信息
            info_lines = [
                f"展商: {exhibit.get('exhibitor', '-')}",
                f"国别: {exhibit.get('country', '-')}",
                f"类别: {exhibit.get('category', '-')}",
            ]
            
            # 负面新闻状态
            if exhibit.get('has_negative_news') is not None:
                news_status = "有负面新闻" if exhibit.get('has_negative_news') else "无负面新闻"
                info_lines.append(f"负面新闻: {news_status}")
            
            for line in info_lines:
                story.append(Paragraph(line, normal_style))
            
            # AI评分
            ai_scores = exhibit.get('ai_scores', {})
            if ai_scores and not ai_scores.get('error'):
                story.append(Spacer(1, 5))
                story.append(Paragraph("AI评分:", normal_style))
                
                scores = ai_scores.get('scores', {})
                for dim, score in scores.items():
                    story.append(Paragraph(f"  - {dim}: {score}分", normal_style))
                
                weighted = ai_scores.get('weighted_score')
                if weighted:
                    story.append(Paragraph(f"  加权总分: {weighted}分", normal_style))
                
                reasoning = ai_scores.get('reasoning', '')
                if reasoning:
                    story.append(Paragraph(f"  评分理由: {reasoning}", normal_style))
            
            # 最终评分
            final_scores = exhibit.get('final_scores', {})
            if final_scores:
                story.append(Spacer(1, 5))
                story.append(Paragraph("最终评分:", normal_style))
                
                scores = final_scores.get('scores', {})
                for dim, score in scores.items():
                    story.append(Paragraph(f"  - {dim}: {score}分", normal_style))
                
                weighted = final_scores.get('weighted_score')
                if weighted:
                    story.append(Paragraph(f"  加权总分: {weighted}分", normal_style))
            
            # 人工备注
            notes = exhibit.get('manual_notes', '')
            if notes:
                story.append(Paragraph(f"备注: {notes}", normal_style))
            
            story.append(Spacer(1, 10))
        
        # 生成PDF
        doc.build(story)
        buffer.seek(0)
        return buffer.getvalue()
    
    def generate_summary_report(self, exhibits: List[Dict[str, Any]], title: str = "展品评选汇总") -> bytes:
        """生成汇总表格式的PDF报告"""
        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=15*mm,
            leftMargin=15*mm,
            topMargin=20*mm,
            bottomMargin=20*mm
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontName=self.chinese_font,
            fontSize=20,
            alignment=1,
            spaceAfter=20
        )
        
        story = []
        story.append(Paragraph(title, title_style))
        
        # 创建表格数据
        table_data = [["序号", "展品名称", "展商", "类别", "AI总分", "最终评分", "状态"]]
        
        for idx, exhibit in enumerate(exhibits, start=1):
            ai_scores = exhibit.get('ai_scores', {})
            ai_total = ai_scores.get('weighted_score', '-') if ai_scores and not ai_scores.get('error') else '-'
            
            final_scores = exhibit.get('final_scores', {})
            final_total = final_scores.get('weighted_score', '-') if final_scores else '-'
            
            status_map = {
                'pending': '待评选',
                'filtered': '已筛选',
                'ai_scored': 'AI已评',
                'confirmed': '已确认',
                'rejected': '已淘汰',
            }
            status = status_map.get(exhibit.get('status', ''), '-')
            
            table_data.append([
                str(idx),
                exhibit.get('name', '-')[:20],  # 截断长名称
                exhibit.get('exhibitor', '-')[:15],
                exhibit.get('category', '-')[:10],
                str(ai_total),
                str(final_total),
                status
            ])
        
        # 创建表格
        table = Table(table_data, colWidths=[25, 80, 60, 50, 45, 45, 45])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4472C4')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, -1), self.chinese_font),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F5F5F5')),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5F5')]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        
        story.append(table)
        
        doc.build(story)
        buffer.seek(0)
        return buffer.getvalue()


# 创建服务实例
pdf_service = PDFService()

